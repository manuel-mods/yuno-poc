import express from 'express';
import cors from 'cors';
import axios from 'axios';
import sqlite3 from 'sqlite3';
import bodyParser from 'body-parser';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3001;

// Yuno API Configuration
const YUNO_CONFIG = {
  baseURL: 'https://api-sandbox.y.uno/v1',
  publicKey:
    'sandbox_gAAAAABokomt9A8B94rJ69iI0XhASZXZmecRraklrXD-IG5jhZH6-0lGZNGTfD8qo8oSF2JgfgbXplT8ZI7RetVmdcBQH5o99GIjksADng2M2azPWG3y5HYxTXRHbq_0Qac3FxMkqfKGRO7cBZ5_uNFbWPum6p2i8OFPSo-wLueusn6C2EWgso9jDk8IvKR2i6NZgbTnmZlIWDT5UGacXJrWsPfKdkelQi8xVzHiiUvid2Xh_KcsmCqJd9aucVFUqpUA-JvuaBka',
  privateKey:
    'gAAAAABokomt6fCzk0k-wur-evVUb370IDgFAxkyuR-XFKlQTow8hKitjiwRAhvAcF2cBF7CdZrPwrk2vgklieC1hMDB5Fpx1AP63w3oMyqWL_9OqYRE36uIx4JkhSC_pJEX5O6Z87Sk5Hnp6mHjDu6hOVm6p6CP8l2oBNaKn_K7OFF1qaWOwQvr75ZlhSwnlbYDyug7sG-C_sUWrahRcwIf9xMVKitfNLUYZ8JuFIzh1r3nMr3eUd8HT-rnO5yiIepImBjdhleh',
  accountId: 'a0fbe382-f87c-45e4-986c-430ac08e9050',
};

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Initialize SQLite Database
const dbPath = path.join(__dirname, 'yuno_customers.db');
const db = new sqlite3.Database(dbPath);

// Create customers table if it doesn't exist
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      document_type TEXT,
      document_number TEXT,
      yuno_customer_id TEXT UNIQUE NOT NULL,
      merchant_customer_id TEXT UNIQUE NOT NULL,
      customer_uuid TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

// Interfaces
interface CustomerData {
  email: string;
  firstName: string;
  lastName: string;
  documentType: string;
  documentNumber: string;
}

interface CheckoutSessionData {
  amount: number;
  currency: string;
  customerId: string;
  description: string;
  orderId: string;
}

// Helper function to get Yuno headers
function getYunoHeaders(usePrivateKey: boolean = false): any {
  return {
    accept: 'application/json',
    charset: 'utf-8',
    'content-type': 'application/json',
    'private-secret-key': usePrivateKey ? YUNO_CONFIG.privateKey : '',
    'public-api-key': YUNO_CONFIG.publicKey,
  };
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Yuno POC Backend is running' });
});

// Get or Create Customer
app.post('/api/customers', async (req, res) => {
  try {
    const {
      email,
      firstName,
      lastName,
      documentType,
      documentNumber,
    }: CustomerData = req.body;

    console.log('Looking for existing customer with email:', email);

    // Check if customer already exists in our database
    db.get(
      'SELECT * FROM customers WHERE email = ?',
      [email],
      async (err, existingCustomer: any) => {
        if (err) {
          console.error('Database error:', err);
          return res
            .status(500)
            .json({ error: 'Database error', details: err.message });
        }

        if (existingCustomer) {
          console.log(
            'Customer found in database:',
            existingCustomer.yuno_customer_id
          );
          return res.json({
            id: existingCustomer.yuno_customer_id,
            merchant_customer_id: existingCustomer.merchant_customer_id,
            customer_uuid: existingCustomer.customer_uuid,
            first_name: existingCustomer.first_name,
            last_name: existingCustomer.last_name,
            email: existingCustomer.email,
            fromDatabase: true,
          });
        }

        // Customer doesn't exist, create new one in Yuno
        console.log('Creating new customer in Yuno...');
        const merchantCustomerId = `CUST_${Date.now()}_${uuidv4().substr(
          0,
          8
        )}`;
        const customerUuid = uuidv4(); // Generate a full UUID v4 for payment purposes

        try {
          const yunoCustomerPayload = {
            merchant_customer_id: merchantCustomerId,
            first_name: firstName,
            last_name: lastName,
            email: email,
          };

          console.log('Yuno customer payload:', yunoCustomerPayload);
          console.log('Generated customer UUID v4:', customerUuid);

          const yunoResponse = await axios.post(
            `${YUNO_CONFIG.baseURL}/customers`,
            yunoCustomerPayload,
            { headers: getYunoHeaders(true) }
          );

          console.log('Yuno customer created:', yunoResponse.data);

          // Save customer to our database
          db.run(
            `INSERT INTO customers
             (email, first_name, last_name, document_type, document_number, yuno_customer_id, merchant_customer_id, customer_uuid)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              email,
              firstName,
              lastName,
              documentType,
              documentNumber,
              yunoResponse.data.id,
              merchantCustomerId,
              customerUuid,
            ],
            function (err) {
              if (err) {
                console.error('Error saving to database:', err);
                return res
                  .status(500)
                  .json({
                    error: 'Failed to save customer',
                    details: err.message,
                  });
              }

              console.log(
                'Customer saved to database with ID:',
                this.lastID
              );

              res.json({
                ...yunoResponse.data,
                customer_uuid: customerUuid,
                fromDatabase: false,
                localId: this.lastID,
              });
            }
          );
        } catch (yunoError: any) {
          console.error(
            'Yuno API error:',
            yunoError.response?.data || yunoError.message
          );
          res.status(500).json({
            error: 'Failed to create customer in Yuno',
            details: yunoError.response?.data || yunoError.message,
          });
        }
      }
    );
  } catch (error: any) {
    console.error('General error:', error);
    res
      .status(500)
      .json({ error: 'Internal server error', details: error.message });
  }
});

// Create Checkout Session
app.post('/api/checkout/sessions', async (req, res) => {
  try {
    const {
      amount,
      currency,
      customerId,
      description,
      orderId,
    }: CheckoutSessionData = req.body;

    console.log('\nStep 2 - Creating checkout session...');
    console.log('Amount:', amount, currency);
    console.log('Customer ID (from Step 1):', customerId);
    console.log('Order ID (from frontend):', orderId);
    console.log('Description:', description);

    const checkoutPayload = {
      country: 'US',
      amount: {
        currency: currency || 'USD',
        value: amount,
      },
      customer_id: customerId,
      merchant_order_id: orderId,
      payment_description: description,
      account_id: YUNO_CONFIG.accountId,
      callback_url: 'http://localhost:4300/payment/callback',
      redirect_url: {
        success: 'http://localhost:4300/payment/success',
        error: 'http://localhost:4300/payment/error',
      },
    };

    console.log('Checkout session payload:', checkoutPayload);

    const yunoResponse = await axios.post(
      `${YUNO_CONFIG.baseURL}/checkout/sessions`,
      checkoutPayload,
      { headers: getYunoHeaders(true) }
    );

    console.log('Step 2 Complete - Checkout session created');
    console.log('   - Session ID:', yunoResponse.data.checkout_session);
    console.log('   - Customer ID:', yunoResponse.data.customer_id);
    console.log('   - Merchant Order ID:', yunoResponse.data.merchant_order_id);
    console.log('   - Amount:', yunoResponse.data.amount);

    res.json(yunoResponse.data);
  } catch (error: any) {
    console.error(
      'Checkout session error:',
      error.response?.data || error.message
    );
    res.status(500).json({
      error: 'Failed to create checkout session',
      details: error.response?.data || error.message,
    });
  }
});

// Create Payment
app.post('/api/payments', async (req, res) => {
  try {
    const { checkoutSession, token, amount, customerId } = req.body;

    console.log('\nStep 4 - Creating payment...');
    console.log('Token (from SDK):', token);
    console.log('Amount:', amount);
    console.log('Checkout Session (from Step 2):', checkoutSession);
    console.log('Customer ID (from Step 1):', customerId);

    // Get checkout session details to retrieve merchant_order_id
    let sessionData: any = {};

    try {
      const sessionResponse = await axios.get(
        `${YUNO_CONFIG.baseURL}/checkout/sessions/${checkoutSession}`,
        { headers: getYunoHeaders(true) }
      );
      sessionData = sessionResponse.data;

      console.log('\nRetrieved session data:');
      console.log('   - Yuno Customer ID (from session):', sessionData.customer_id);
      console.log('   - Merchant Order ID:', sessionData.merchant_order_id);
      console.log('   - Description:', sessionData.payment_description);
      console.log('   - Amount:', sessionData.amount);

      if (customerId && customerId !== sessionData.customer_id) {
        console.warn('Customer ID mismatch!');
        console.warn('   From request:', customerId);
        console.warn('   From session:', sessionData.customer_id);
      }
    } catch (error: any) {
      console.error('Could not retrieve session details:', error.message);
      return res.status(500).json({
        error: 'Failed to retrieve checkout session details',
        details: error.message,
      });
    }

    if (!sessionData.customer_id) {
      console.error('No customer ID available for payment');
      return res.status(400).json({
        error: 'Customer ID is required for payment creation',
      });
    }

    // Use the merchant_order_id and description from the checkout session
    const orderId = sessionData.merchant_order_id;
    const description = sessionData.payment_description;

    // Use the Yuno customer ID from the checkout session
    // This is the customer ID that Yuno returned when we created the customer
    const yunoCustomerId = sessionData.customer_id;
    console.log('   - Yuno Customer ID (for payment):', yunoCustomerId);

    const paymentPayload = {
      account_id: YUNO_CONFIG.accountId,
      merchant_order_id: orderId,
      description: description,
      country: 'US',
      amount: {
        currency: 'USD',
        value: amount,
      },
      checkout: {
        session: checkoutSession,
      },
      customer_payer: {
        id: yunoCustomerId,  // Using Yuno's customer ID
      },
      payment_method: {
        token: token,
      },
    };

    console.log('\nPayment payload being sent to Yuno:');
    console.log('   - Account ID:', paymentPayload.account_id);
    console.log('   - Merchant Order ID:', paymentPayload.merchant_order_id);
    console.log('   - Description:', paymentPayload.description);
    console.log('   - Amount:', paymentPayload.amount);
    console.log('   - Checkout Session:', paymentPayload.checkout.session);
    console.log('   - Customer Payer ID (Yuno customer ID):', paymentPayload.customer_payer.id);
    console.log(
      '   - Payment Method Token:',
      paymentPayload.payment_method.token
    );

    // Generate idempotency key for this payment
    const idempotencyKey = `payment_${Date.now()}_${uuidv4()}`;
    console.log('   - Idempotency Key:', idempotencyKey);

    // Add idempotency key to headers
    const headers = {
      ...getYunoHeaders(true),
      'x-idempotency-key': idempotencyKey,
    };

    const yunoResponse = await axios.post(
      `${YUNO_CONFIG.baseURL}/payments`,
      paymentPayload,
      { headers }
    );

    console.log('\nStep 4 Complete - Payment created successfully!');
    console.log('   - Payment ID:', yunoResponse.data.id);
    console.log('   - Status:', yunoResponse.data.status);
    console.log('   - Merchant Order ID:', yunoResponse.data.merchant_order_id);

    res.json(yunoResponse.data);
  } catch (error: any) {
    console.error('Payment error:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to create payment',
      details: error.response?.data || error.message,
    });
  }
});

// Get Payment Status
app.get('/api/payments/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;

    console.log('Getting payment status for:', paymentId);

    const yunoResponse = await axios.get(
      `${YUNO_CONFIG.baseURL}/payments/${paymentId}`,
      { headers: getYunoHeaders(true) }
    );

    console.log('Payment status:', yunoResponse.data);

    res.json(yunoResponse.data);
  } catch (error: any) {
    console.error(
      'Payment status error:',
      error.response?.data || error.message
    );
    res.status(500).json({
      error: 'Failed to get payment status',
      details: error.response?.data || error.message,
    });
  }
});

// List all customers (for debugging)
app.get('/api/customers', (req, res) => {
  db.all('SELECT * FROM customers ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      return res
        .status(500)
        .json({ error: 'Database error', details: err.message });
    }
    res.json(rows);
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`\nYuno POC Backend Server started on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`Database: ${dbPath}`);
  console.log(`Yuno API: ${YUNO_CONFIG.baseURL}`);
  console.log('Ready to handle requests!\n');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    } else {
      console.log('Database connection closed.');
    }
    process.exit(0);
  });
});

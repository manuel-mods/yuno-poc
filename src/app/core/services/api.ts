import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { Yuno } from '@yuno-payments/sdk-web-types';

declare global {
  interface Window {
    Yuno: any;
  }
}

export interface YunoCustomer {
  id: string;
  merchant_customer_id: string;
  first_name: string;
  last_name: string;
  email: string;
  created_at?: string;
  updated_at?: string;
}

export interface YunoCheckoutSession {
  checkout_session: string;
  country: string;
  amount: {
    currency: string;
    value: number;
  };
  customer_id: string;
  merchant_order_id: string;
  payment_description: string;
}

export interface YunoPaymentMethod {
  type: string;
  token: string;
  vaulted_token?: string;
}

export interface YunoPaymentRequest {
  checkout_session: string;
  payment_method: YunoPaymentMethod;
  customer_payer: {
    email: string;
    first_name: string;
    last_name: string;
    document: {
      document_type: string;
      document_number: string;
    };
  };
}

export interface YunoPaymentResponse {
  id: string;
  status: string;
  payment_method: YunoPaymentMethod;
  amount: {
    currency: string;
    value: number;
  };
  created_at: string;
}

@Injectable({
  providedIn: 'root',
})
export class YunoApiService {
  private readonly BACKEND_URL = 'http://localhost:3001/api'; // Our Node.js backend
  private readonly PUBLIC_API_KEY =
    'sandbox_gAAAAABokomt9A8B94rJ69iI0XhASZXZmecRraklrXD-IG5jhZH6-0lGZNGTfD8qo8oSF2JgfgbXplT8ZI7RetVmdcBQH5o99GIjksADng2M2azPWG3y5HYxTXRHbq_0Qac3FxMkqfKGRO7cBZ5_uNFbWPum6p2i8OFPSo-wLueusn6C2EWgso9jDk8IvKR2i6NZgbTnmZlIWDT5UGacXJrWsPfKdkelQi8xVzHiiUvid2Xh_KcsmCqJd9aucVFUqpUA-JvuaBka';

  // Store checkout amount and customer ID for payment creation
  private currentCheckoutAmount: number = 0;
  private currentCustomerId: string = '';

  constructor(private http: HttpClient) {}

  createOrGetCustomer(customerData: {
    email: string;
    firstName: string;
    lastName: string;
    documentType: string;
    documentNumber: string;
  }): Observable<YunoCustomer> {
    return this.http.post<YunoCustomer>(
      `${this.BACKEND_URL}/customers`,
      customerData
    );
  }

  createCheckoutSession(orderData: {
    amount: number;
    currency: string;
    customerId: string;
    description: string;
    orderId: string;
  }): Observable<YunoCheckoutSession> {
    // Store amount and customer ID for later use in payment creation
    this.currentCheckoutAmount = orderData.amount;
    this.currentCustomerId = orderData.customerId;

    console.log('Creating checkout session via backend...');
    console.log('Order data:', orderData);

    return this.http.post<YunoCheckoutSession>(
      `${this.BACKEND_URL}/checkout/sessions`,
      orderData
    );
  }

  getPaymentStatus(paymentId: string): Observable<YunoPaymentResponse> {
    return this.http.get<YunoPaymentResponse>(
      `${this.BACKEND_URL}/payments/${paymentId}`
    );
  }

  async initializeYunoSDK(checkoutSession: string): Promise<any> {
    return new Promise((resolve) => {
      // Check if script already loaded
      if (window.Yuno) {
        this.startSeamlessCheckout(checkoutSession, resolve);
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://sdk-web.y.uno/v1/static/js/main.min.js';
      script.async = true;
      script.onload = () => {
        if (window.Yuno) {
          this.startSeamlessCheckout(checkoutSession, resolve);
        } else {
          resolve(null);
        }
      };
      script.onerror = () => {
        console.error('Failed to load Yuno SDK');
        resolve(null);
      };
      document.head.appendChild(script);
    });
  }

  private async startSeamlessCheckout(
    checkoutSession: string,
    resolve: (value: any) => void
  ): Promise<void> {
    try {
      // Initialize Yuno with configuration
      const yuno = await window.Yuno.initialize(this.PUBLIC_API_KEY);

      console.log(
        '🔍 Yuno SDK methods available:',
        Object.getOwnPropertyNames(yuno)
      );
      console.log('🔍 Yuno SDK type:', typeof yuno);
      console.log('🔍 Yuno instance:', yuno);

      // Use the correct SDK flow: startCheckout first
      console.log('✅ Using startCheckout method');
      await yuno.startCheckout({
        checkoutSession: checkoutSession,
        elementSelector: '#yuno-seamless-container',
        countryCode: 'US',
        language: 'es',
        showLoading: false,
        card: {
          type: 'step',
          styles: '',
          cardSaveEnable: false,
          texts: {},
        },
        yunoCreatePayment: async (
          oneTimeToken: string,
          tokenWithInformation: any
        ) => {
          console.log('✅ OTT received from SDK:', oneTimeToken);
          console.log('Token information:', tokenWithInformation);
          try {
            // Create payment with the OTT
            await this.createPayment(
              oneTimeToken,
              checkoutSession,
              this.currentCheckoutAmount,
              this.currentCustomerId
            );

            // Continue to show payment status
            await yuno.continuePayment({ showPaymentStatus: true });
          } catch (error) {
            console.error('Error creating payment:', error);
            throw error;
          }
        },
        yunoPaymentResult: (data: any) => {
          console.log('Payment result:', data);
          yuno.hideLoader();

          if (data.status === 'APPROVED' || data.status === 'SUCCEEDED') {
            window.dispatchEvent(
              new CustomEvent('yunoPaymentSuccess', { detail: data })
            );
          }
        },
        yunoError: (error: any, data: any) => {
          console.error('Yuno error occurred:', error, data);
          yuno.hideLoader();

          window.dispatchEvent(
            new CustomEvent('yunoPaymentError', { detail: { error, data } })
          );
        },
      });

      // Mount the checkout UI with required parameters
      console.log('✅ Mounting checkout UI');
      await yuno.mountCheckoutLite({
        paymentMethodType: 'CARD',
      });
      // await yuno.mountSeamlessCheckout();

      resolve(yuno);
    } catch (error) {
      console.error('Error starting seamless checkout:', error);
      resolve(null);
    }
  }

  async createPayment(
    oneTimeToken: string,
    checkoutSession: string,
    amount?: number,
    customerId?: string
  ): Promise<any> {
    const paymentData = {
      checkoutSession: checkoutSession,
      token: oneTimeToken,
      amount: amount || this.currentCheckoutAmount || 100,
      customerId: customerId,
    };

    console.log('Creating payment via backend...');
    console.log('Payment data:', paymentData);

    return this.http
      .post(`${this.BACKEND_URL}/payments`, paymentData)
      .toPromise();
  }

  private generateSessionId(): string {
    return (
      'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    );
  }
}

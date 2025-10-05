import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { CartItem } from '../../core/models/product.model';
import { YunoApiService } from '../../core/services/api';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <!-- Paris.cl Header -->
    <header class="paris-header">
      <div class="container">
        <div class="header-content">
          <!-- Logo Section -->
          <div class="logo-section">
            <svg
              class="paris-logo"
              viewBox="0 0 64 64"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.74641 32C4.74641 47.0813 16.9952 59.2536 32 59.2536C47.0048 59.2536 59.2536 47.0813 59.2536 32.0766C59.2536 17.0718 47.0813 4.82297 32 4.82297C16.9952 4.82297 4.74641 16.9952 4.74641 32ZM0 32C0 14.3158 14.3158 0 32 0C49.6842 0 64 14.3923 64 32C64 49.6842 49.6842 64 32 64C14.3158 64 0 49.6842 0 32Z"
                fill="white"
              />
              <path
                d="M3.13738 32C3.13738 16.0765 16.0752 3.13872 31.9986 3.13872C47.9221 3.13872 60.8599 16.0765 60.8599 32C60.8599 47.9234 47.9221 60.8612 31.9986 60.8612C16.0752 60.8612 3.13738 48 3.13738 32Z"
                fill="#006DFF"
              />
              <path
                d="M48.1526 9.79859C48.1526 6.8895 50.5258 4.59285 53.3584 4.59285C56.2675 4.59285 58.5641 6.96605 58.5641 9.79859C58.5641 12.7077 56.1909 15.0043 53.3584 15.0043C50.5258 15.0043 48.1526 12.6311 48.1526 9.79859Z"
                fill="white"
              />
              <path
                d="M50.6021 9.79929C50.6021 8.26819 51.827 6.96675 53.4347 6.96675C54.9658 6.96675 56.2672 8.19163 56.2672 9.79929C56.2672 11.3304 55.0423 12.6318 53.4347 12.6318C51.827 12.6318 50.6021 11.3304 50.6021 9.79929Z"
                fill="#006DFF"
              />
            </svg>
            <h1 class="brand-name">Checkout</h1>
          </div>

          <!-- Search Bar -->
          <div class="search-bar">
            <input
              type="text"
              class="search-input"
              placeholder="¿Qué estás buscando?"
            />
          </div>

          <!-- Header Actions -->
          <div class="header-actions">
            <a href="#" class="header-link">
              <i class="fas fa-user"></i>
              <span>Mi cuenta</span>
            </a>
            <a
              href="#"
              class="header-link cart-badge"
              (click)="goBack(); $event.preventDefault()"
            >
              <i class="fas fa-shopping-cart"></i>
              <span *ngIf="getTotalItems() > 0" class="badge">{{
                getTotalItems()
              }}</span>
            </a>
          </div>
        </div>
      </div>
    </header>

    <div class="container py-5">
      <h2 class="mb-4">Finalizar Compra</h2>

      <div class="row">
        <!-- Order Summary -->
        <div class="col-md-4 order-md-2 mb-4">
          <h4 class="d-flex justify-content-between align-items-center mb-3">
            <span class="text-muted">Tu carrito</span>
            <span class="badge bg-secondary rounded-pill">{{
              getTotalItems()
            }}</span>
          </h4>
          <ul class="list-group mb-3">
            <li
              class="list-group-item d-flex justify-content-between lh-sm"
              *ngFor="let item of cart()"
            >
              <div>
                <h6 class="my-0">{{ item.product.name }}</h6>
                <small class="text-muted">Cantidad: {{ item.quantity }}</small>
              </div>
              <span class="text-muted"
                >{{ item.product.currency }}
                {{ (item.product.price * item.quantity).toFixed(2) }}</span
              >
            </li>
            <li class="list-group-item d-flex justify-content-between">
              <span>Total (USD)</span>
              <strong>{{ getTotal().toFixed(2) }}</strong>
            </li>
          </ul>
        </div>

        <!-- Customer Information -->
        <div class="col-md-8 order-md-1">
          <h4 class="mb-3">Información del cliente</h4>
          <form [formGroup]="checkoutForm" (ngSubmit)="onSubmit()">
            <div class="row g-3">
              <div class="col-sm-6">
                <label for="firstName" class="form-label">Nombre</label>
                <input
                  type="text"
                  class="form-control"
                  id="firstName"
                  formControlName="firstName"
                  required
                />
                <div
                  class="invalid-feedback"
                  *ngIf="
                    checkoutForm.get('firstName')?.invalid &&
                    checkoutForm.get('firstName')?.touched
                  "
                >
                  El nombre es requerido
                </div>
              </div>

              <div class="col-sm-6">
                <label for="lastName" class="form-label">Apellido</label>
                <input
                  type="text"
                  class="form-control"
                  id="lastName"
                  formControlName="lastName"
                  required
                />
                <div
                  class="invalid-feedback"
                  *ngIf="
                    checkoutForm.get('lastName')?.invalid &&
                    checkoutForm.get('lastName')?.touched
                  "
                >
                  El apellido es requerido
                </div>
              </div>

              <div class="col-12">
                <label for="email" class="form-label">Email</label>
                <input
                  type="email"
                  class="form-control"
                  id="email"
                  formControlName="email"
                  placeholder="tu@ejemplo.com"
                  required
                />
                <div
                  class="invalid-feedback"
                  *ngIf="
                    checkoutForm.get('email')?.invalid &&
                    checkoutForm.get('email')?.touched
                  "
                >
                  Ingrese un email válido
                </div>
              </div>

              <div class="col-sm-6">
                <label for="documentType" class="form-label"
                  >Tipo de documento</label
                >
                <select
                  class="form-select"
                  id="documentType"
                  formControlName="documentType"
                  required
                >
                  <option value="">Seleccionar...</option>
                  <option value="DNI">DNI</option>
                  <option value="PASSPORT">Pasaporte</option>
                  <option value="RUT">RUT</option>
                  <option value="OTHER">Otro</option>
                </select>
                <div
                  class="invalid-feedback"
                  *ngIf="
                    checkoutForm.get('documentType')?.invalid &&
                    checkoutForm.get('documentType')?.touched
                  "
                >
                  Seleccione un tipo de documento
                </div>
              </div>

              <div class="col-sm-6">
                <label for="documentNumber" class="form-label"
                  >Número de documento</label
                >
                <input
                  type="text"
                  class="form-control"
                  id="documentNumber"
                  formControlName="documentNumber"
                  required
                />
                <div
                  class="invalid-feedback"
                  *ngIf="
                    checkoutForm.get('documentNumber')?.invalid &&
                    checkoutForm.get('documentNumber')?.touched
                  "
                >
                  El número de documento es requerido
                </div>
              </div>
            </div>

            <hr class="my-4" />

            <h4 class="mb-3">Método de pago</h4>

            <div class="alert alert-info" role="alert">
              <i class="fas fa-info-circle me-2"></i>
              Al hacer clic en "Proceder al Pago", serás redirigido a la
              pasarela segura de Yuno para completar tu pago.
            </div>

            <div>
              <!-- Yuno Seamless Checkout Container -->
              <div id="yuno-seamless-container" class="mb-4"></div>

              <!-- Additional containers for render mode -->
              <div id="yuno-apm-form" class="mb-3"></div>
              <div id="yuno-action-form" class="mb-3"></div>
            </div>

            <div class="d-flex justify-content-between">
              <button
                type="button"
                class="btn btn-secondary"
                (click)="goBack()"
              >
                <i class="fas fa-arrow-left me-2"></i>
                Volver
              </button>
              <button
                *ngIf="!checkoutSessionId()"
                type="submit"
                class="btn btn-primary btn-lg"
                [disabled]="!checkoutForm.valid || processing()"
              >
                <span *ngIf="!processing()">
                  <i class="fas fa-lock me-2"></i>
                  Iniciar Checkout
                </span>
                <span *ngIf="processing()">
                  <span
                    class="spinner-border spinner-border-sm me-2"
                    role="status"
                  ></span>
                  Procesando...
                </span>
              </button>
              <!-- The payment button is handled by Yuno Seamless Checkout -->
            </div>
          </form>

          <!-- Error Alert -->
          <div
            class="alert alert-danger mt-3"
            role="alert"
            *ngIf="errorMessage()"
          >
            <i class="fas fa-exclamation-triangle me-2"></i>
            {{ errorMessage() }}
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .invalid-feedback {
        display: block;
      }
      .form-control.ng-invalid.ng-touched {
        border-color: #dc3545;
      }
      .spinner-border-sm {
        width: 1rem;
        height: 1rem;
        border-width: 0.2em;
      }
    `,
  ],
})
export class CheckoutComponent implements OnInit, OnDestroy {
  cart = signal<CartItem[]>([]);
  checkoutForm: FormGroup;
  processing = signal(false);
  errorMessage = signal('');
  checkoutSessionId = signal('');
  yunoInstance: any = null;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private yunoApi: YunoApiService
  ) {
    this.checkoutForm = this.fb.group({
      firstName: ['Juan', [Validators.required, Validators.minLength(2)]],
      lastName: ['Pérez', [Validators.required, Validators.minLength(2)]],
      email: ['juan.perez@email.com', [Validators.required, Validators.email]],
      documentType: ['DNI', Validators.required],
      documentNumber: [
        '12345678',
        [Validators.required, Validators.minLength(5)],
      ],
    });
  }

  ngOnInit(): void {
    const cartData = sessionStorage.getItem('cart');
    if (cartData) {
      this.cart.set(JSON.parse(cartData));
      if (this.cart().length === 0) {
        this.router.navigate(['/products']);
      }
    } else {
      this.router.navigate(['/products']);
    }

    // Listen for Yuno payment events
    this.setupYunoEventListeners();
  }

  getTotalItems(): number {
    return this.cart().reduce((sum, item) => sum + item.quantity, 0);
  }

  getTotal(): number {
    return this.cart().reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
  }

  goBack(): void {
    this.router.navigate(['/products']);
  }

  private setupYunoEventListeners(): void {
    // Listen for successful payment
    this.handlePaymentSuccess = (event: any) => {
      console.log('Payment successful:', event.detail);
      sessionStorage.removeItem('cart');
      this.router.navigate(['/payment/success']);
    };

    // Listen for payment errors
    this.handlePaymentError = (event: any) => {
      console.error('Payment error:', event.detail);
      this.errorMessage.set(
        'Error al procesar el pago. Por favor, intente nuevamente.'
      );
      this.processing.set(false);
    };

    window.addEventListener('yunoPaymentSuccess', this.handlePaymentSuccess);
    window.addEventListener('yunoPaymentError', this.handlePaymentError);
  }

  private handlePaymentSuccess!: (event: any) => void;
  private handlePaymentError!: (event: any) => void;

  ngOnDestroy(): void {
    // Clean up event listeners
    if (this.handlePaymentSuccess) {
      window.removeEventListener(
        'yunoPaymentSuccess',
        this.handlePaymentSuccess
      );
    }
    if (this.handlePaymentError) {
      window.removeEventListener('yunoPaymentError', this.handlePaymentError);
    }
  }

  async onSubmit(): Promise<void> {
    if (this.checkoutForm.invalid) {
      Object.keys(this.checkoutForm.controls).forEach((key) => {
        this.checkoutForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.processing.set(true);
    this.errorMessage.set('');

    try {
      const formValue = this.checkoutForm.value;
      const total = this.getTotal();
      const orderId = 'ORDER_' + Date.now();

      // Step 1: Create or get customer (backend genera el merchantCustomerId)
      const customerData = {
        email: formValue.email,
        firstName: formValue.firstName,
        lastName: formValue.lastName,
        documentType: formValue.documentType,
        documentNumber: formValue.documentNumber,
      };

      this.yunoApi.createOrGetCustomer(customerData).subscribe({
        next: (customer) => {
          console.log('✅ Step 1 - Customer created/retrieved:', customer);
          console.log('   - Yuno Customer ID:', customer.id);
          console.log(
            '   - Merchant Customer ID:',
            customer.merchant_customer_id
          );

          // Step 2: Create checkout session with the customer ID
          const sessionData = {
            amount: total,
            currency: 'USD',
            customerId: customer.id, // Usar el Yuno customer ID
            description: `Compra de ${this.getTotalItems()} productos`,
            orderId: orderId, // Este orderId se usará en todo el flujo
          };

          console.log(
            '🛒 Step 2 - Creating checkout session with:',
            sessionData
          );

          this.yunoApi.createCheckoutSession(sessionData).subscribe({
            next: async (response) => {
              console.log(
                '✅ Step 2 - Checkout session created:',
                response.checkout_session
              );
              this.checkoutSessionId.set(response.checkout_session);

              // Step 3: Initialize Yuno SDK with the checkout session
              console.log('🎨 Step 3 - Initializing Yuno SDK...');
              this.yunoInstance = await this.yunoApi.initializeYunoSDK(
                response.checkout_session
              );

              if (this.yunoInstance) {
                console.log('Yuno Seamless Checkout initialized successfully');
                this.processing.set(false);

                // The seamless checkout UI is now rendered
                // User can complete the payment process
              } else {
                this.errorMessage.set(
                  'Error al inicializar el SDK de Yuno. Por favor, intente nuevamente.'
                );
                this.processing.set(false);
              }
            },
            error: (error) => {
              console.error('Error creating checkout session:', error);
              this.errorMessage.set(
                'Error al crear la sesión de pago. Por favor, intente nuevamente.'
              );
              this.processing.set(false);
            },
          });
        },
        error: (error) => {
          console.error('Error creating customer:', error);
          this.errorMessage.set(
            'Error al crear el cliente. Por favor, intente nuevamente.'
          );
          this.processing.set(false);
        },
      });
    } catch (error) {
      console.error('Error processing checkout:', error);
      this.errorMessage.set(
        'Ocurrió un error al procesar el checkout. Por favor, intente nuevamente.'
      );
      this.processing.set(false);
    }
  }
}

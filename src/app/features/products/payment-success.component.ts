import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-payment-success',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="container py-5">
      <div class="row justify-content-center">
        <div class="col-md-6 text-center">
          <div class="card">
            <div class="card-body py-5">
              <i class="fas fa-check-circle text-success mb-4" style="font-size: 5rem;"></i>
              <h1 class="text-success mb-3">¡Pago Exitoso!</h1>
              <p class="lead mb-4">
                Tu pedido ha sido procesado exitosamente.
              </p>
              <p class="text-muted mb-4">
                Recibirás un email de confirmación con los detalles de tu compra.
              </p>
              <button class="btn btn-primary btn-lg" (click)="goToProducts()">
                <i class="fas fa-shopping-bag me-2"></i>
                Continuar Comprando
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class PaymentSuccessComponent {
  constructor(private router: Router) {}

  goToProducts(): void {
    this.router.navigate(['/products']);
  }
}
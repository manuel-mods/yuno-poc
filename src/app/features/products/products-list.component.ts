import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Product, CartItem } from '../../core/models/product.model';
import { ProductsService } from '../../core/services/products.service';

@Component({
  selector: 'app-products-list',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Paris.cl Header -->
    <header class="paris-header">
      <div class="container">
        <div class="header-content">
          <!-- Logo Section -->
          <div class="logo-section">
            <svg class="paris-logo" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M4.74641 32C4.74641 47.0813 16.9952 59.2536 32 59.2536C47.0048 59.2536 59.2536 47.0813 59.2536 32.0766C59.2536 17.0718 47.0813 4.82297 32 4.82297C16.9952 4.82297 4.74641 16.9952 4.74641 32ZM0 32C0 14.3158 14.3158 0 32 0C49.6842 0 64 14.3923 64 32C64 49.6842 49.6842 64 32 64C14.3158 64 0 49.6842 0 32Z" fill="white"/>
              <path d="M3.13738 32C3.13738 16.0765 16.0752 3.13872 31.9986 3.13872C47.9221 3.13872 60.8599 16.0765 60.8599 32C60.8599 47.9234 47.9221 60.8612 31.9986 60.8612C16.0752 60.8612 3.13738 48 3.13738 32Z" fill="#006DFF"/>
              <path d="M48.1526 9.79859C48.1526 6.8895 50.5258 4.59285 53.3584 4.59285C56.2675 4.59285 58.5641 6.96605 58.5641 9.79859C58.5641 12.7077 56.1909 15.0043 53.3584 15.0043C50.5258 15.0043 48.1526 12.6311 48.1526 9.79859Z" fill="white"/>
              <path d="M50.6021 9.79929C50.6021 8.26819 51.827 6.96675 53.4347 6.96675C54.9658 6.96675 56.2672 8.19163 56.2672 9.79929C56.2672 11.3304 55.0423 12.6318 53.4347 12.6318C51.827 12.6318 50.6021 11.3304 50.6021 9.79929Z" fill="#006DFF"/>
            </svg>
            <h1 class="brand-name">Tienda</h1>
          </div>

          <!-- Search Bar -->
          <div class="search-bar">
            <input
              type="text"
              class="search-input"
              placeholder="¿Qué estás buscando?"
            >
          </div>

          <!-- Header Actions -->
          <div class="header-actions">
            <a href="#" class="header-link">
              <i class="fas fa-user"></i>
              <span>Mi cuenta</span>
            </a>
            <a href="#" class="header-link cart-badge">
              <i class="fas fa-shopping-cart"></i>
              <span *ngIf="getTotalItems() > 0" class="badge">{{ getTotalItems() }}</span>
            </a>
          </div>
        </div>
      </div>
    </header>

    <div class="container py-4">
      <div class="row">
        <!-- Products Grid -->
        <div class="col-lg-8 col-md-7 mb-4">
          <div class="row row-cols-1 row-cols-sm-2 g-4">
            <div class="col" *ngFor="let product of products()">
              <div class="card card-product">
                <img [src]="product.imageUrl" [alt]="product.name" class="card-img-top">
                <div class="card-body">
                  <h3 class="card-title">{{ product.name }}</h3>
                  <p class="card-text text-muted">{{ product.description }}</p>

                  <div class="d-flex justify-content-between align-items-center mb-3">
                    <div class="text-price">\${{ product.price.toLocaleString('es-CL') }}</div>
                    <span class="badge badge-success" *ngIf="product.stock > 0">
                      Stock: {{ product.stock }}
                    </span>
                  </div>

                  <button
                    class="btn btn-primary w-100 btn-lg"
                    [disabled]="product.stock === 0"
                    (click)="addToCart(product)">
                    <i class="fas fa-shopping-cart me-2"></i>
                    Agregar al Carrito
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Summary Sidebar -->
        <div class="col-lg-4 col-md-5">
          <div class="card card-summary">
            <div class="card-body">
              <div class="summary-title">
                <i class="fas fa-shopping-cart me-2"></i>
                Resumen de Compra
              </div>

              <div *ngIf="cart().length === 0" class="text-center py-4 text-muted">
                <i class="fas fa-shopping-bag fa-3x mb-3 opacity-25"></i>
                <p>Tu carrito está vacío</p>
              </div>

              <div *ngIf="cart().length > 0">
                <!-- Cart Items -->
                <div class="mb-3" *ngFor="let item of cart()">
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <div class="flex-grow-1">
                      <div class="fw-semibold">{{ item.product.name }}</div>
                      <div class="text-muted small">
                        \${{ item.product.price.toLocaleString('es-CL') }} x {{ item.quantity }}
                      </div>
                    </div>
                    <button
                      class="btn btn-sm btn-link text-danger p-0"
                      (click)="removeFromCart(item.product.id)"
                      title="Eliminar">
                      <i class="fas fa-times"></i>
                    </button>
                  </div>
                  <div class="text-end fw-semibold">
                    \${{ (item.product.price * item.quantity).toLocaleString('es-CL') }}
                  </div>
                  <hr>
                </div>

                <!-- Summary Rows -->
                <div class="summary-row">
                  <span>Productos ({{ getTotalItems() }})</span>
                  <span>\${{ getTotal().toLocaleString('es-CL') }}</span>
                </div>

                <div class="summary-row total">
                  <span>Total</span>
                  <span>\${{ getTotal().toLocaleString('es-CL') }}</span>
                </div>

                <button class="btn btn-primary w-100 btn-lg mt-3" (click)="goToCheckout()">
                  <i class="fas fa-credit-card me-2"></i>
                  Continuar con el pago
                </button>

                <div class="text-center mt-3">
                  <small class="text-muted">
                    <i class="fas fa-lock me-1"></i>
                    Pagar es 100% seguro
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class ProductsListComponent implements OnInit {
  products = signal<Product[]>([]);
  cart = signal<CartItem[]>([]);

  constructor(
    private productsService: ProductsService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.productsService.getProducts().subscribe({
      next: (products) => this.products.set(products),
      error: (error) => console.error('Error loading products:', error)
    });
  }

  addToCart(product: Product): void {
    console.log('Adding to cart:', product.name);
    const currentCart = this.cart();
    const existingItem = currentCart.find(item => item.product.id === product.id);

    if (existingItem) {
      existingItem.quantity++;
      this.cart.set([...currentCart]);
      console.log('Updated quantity for existing item:', existingItem.quantity);
    } else {
      const newCart = [...currentCart, { product, quantity: 1 }];
      this.cart.set(newCart);
      console.log('Added new item to cart. Cart size:', newCart.length);
    }
    console.log('Current cart:', this.cart());
  }

  removeFromCart(productId: string): void {
    const currentCart = this.cart();
    const updatedCart = currentCart.filter(item => item.product.id !== productId);
    this.cart.set(updatedCart);
    console.log('Removed product from cart:', productId);
  }

  getTotalItems(): number {
    return this.cart().reduce((sum, item) => sum + item.quantity, 0);
  }

  getTotal(): number {
    return this.cart().reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }

  goToCheckout(): void {
    sessionStorage.setItem('cart', JSON.stringify(this.cart()));
    this.router.navigate(['/checkout']);
  }
}
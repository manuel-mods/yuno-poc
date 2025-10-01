import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/products',
    pathMatch: 'full'
  },
  {
    path: 'products',
    loadComponent: () => import('./features/products/products-list.component').then(m => m.ProductsListComponent)
  },
  {
    path: 'checkout',
    loadComponent: () => import('./features/products/checkout.component').then(m => m.CheckoutComponent)
  },
  {
    path: 'payment/success',
    loadComponent: () => import('./features/products/payment-success.component').then(m => m.PaymentSuccessComponent)
  }
];

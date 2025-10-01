import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Product } from '../models/product.model';

@Injectable({
  providedIn: 'root'
})
export class ProductsService {
  private mockProducts: Product[] = [
    {
      id: 'prod-002',
      name: 'iPhone 15 Pro 512GB Naranjo Liberado',
      description: 'Smartphone con chip A17 Pro, cámara de 48MP y pantalla Super Retina XDR de 6.1"',
      price: 1199.99,
      currency: 'USD',
      imageUrl: 'https://store.storeimages.cdn-apple.com/4668/as-images.apple.com/is/iphone-15-pro-finish-select-202309-6-1inch-naturaltitanium?wid=5120&hei=2880&fmt=p-jpg&qlt=80&.v=1692895395174',
      stock: 8
    },
    {
      id: 'prod-003',
      name: 'AirPods Pro (2da Generación)',
      description: 'Auriculares inalámbricos con cancelación activa de ruido, audio espacial y estuche MagSafe',
      price: 249.99,
      currency: 'USD',
      imageUrl: 'https://store.storeimages.cdn-apple.com/4668/as-images.apple.com/is/MQD83?wid=2000&hei=2000&fmt=jpeg&qlt=90&.v=1660803972361',
      stock: 12
    }
  ];

  getProducts(): Observable<Product[]> {
    return of(this.mockProducts);
  }

  getProductById(id: string): Observable<Product | undefined> {
    return of(this.mockProducts.find(p => p.id === id));
  }
}
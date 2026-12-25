import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';

export interface SavedAddress {
  addressId: number;
  fullAddress: string;
  postalCode?: string | null;
  city: string;
  userId: number;
  latitude?: number | null;
  longitude?: number | null;
}

export interface GeocodedAddress {
  fullAddress: string;
  city: string;
  postalCode: string;
}

@Injectable({ providedIn: 'root' })
export class AddressService {
  private readonly apiUrl: string;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    configService: ConfigService,
  ) {
    this.apiUrl = configService.getApiUri();
  }

  getMyAddresses(): Observable<SavedAddress[]> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });

    return this.http
      .get<{ collection?: SavedAddress[] }>(`${this.apiUrl}/address/my/addresses`, { headers })
      .pipe(map((response) => response?.collection ?? []));
  }

  reverseGeocode(latitude: number, longitude: number, language: string): Observable<GeocodedAddress> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });

    return this.http.get<GeocodedAddress>(`${this.apiUrl}/address/reverse-geocode`, {
      headers,
      params: { lat: latitude, lon: longitude, language },
    });
  }

  saveAddress(address: Pick<SavedAddress, 'fullAddress' | 'city' | 'latitude' | 'longitude'> &
    Partial<Pick<SavedAddress, 'postalCode'>>): Observable<SavedAddress> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });

    return this.http.post<SavedAddress>(`${this.apiUrl}/address`, address, { headers });
  }

  deleteAddress(addressId: number): Observable<boolean> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });

    return this.http.delete<boolean>(`${this.apiUrl}/address/${addressId}`, { headers });
  }

  getSelectedAddress(userId: number): SavedAddress | null {
    try {
      const saved = localStorage.getItem(this.storageKey(userId));
      return saved ? JSON.parse(saved) as SavedAddress : null;
    } catch {
      return null;
    }
  }

  saveSelectedAddress(userId: number, address: SavedAddress): void {
    localStorage.setItem(this.storageKey(userId), JSON.stringify(address));
  }

  clearSelectedAddress(userId: number): void {
    localStorage.removeItem(this.storageKey(userId));
  }

  private storageKey(userId: number): string {
    return `store-selected-address-${userId}`;
  }
}
import { AfterViewInit, Component, ElementRef, EventEmitter, NgZone, OnDestroy, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';
import { LanguageService } from '../../service/language.service';
import { AddressService } from '../../service/address.service';
import { Subscription } from 'rxjs';

export interface MapLocation {
  latitude: number;
  longitude: number;
  fullAddress?: string;
  city?: string;
  postalCode?: string;
}

@Component({
  selector: 'app-address-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './address-map.component.html',
  styleUrl: './address-map.component.css',
})
export class AddressMapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapContainer') private mapContainer!: ElementRef<HTMLDivElement>;
  @Output() locationSelected = new EventEmitter<MapLocation>();

  selectedLocation: MapLocation | null = null;
  locationError = false;
  addressLookupLoading = false;
  addressLookupError = false;

  private map: L.Map | null = null;
  private marker: L.CircleMarker | null = null;
  private addressLookup?: Subscription;

  constructor(
    public languageService: LanguageService,
    private zone: NgZone,
    private addressService: AddressService,
  ) {}

  ngAfterViewInit(): void {
    this.map = L.map(this.mapContainer.nativeElement, {
      center: [30.0444, 31.2357],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',
    }).addTo(this.map);

    this.map.on('click', (event: L.LeafletMouseEvent) => this.setLocation(event.latlng));
  }

  useCurrentLocation(): void {
    if (!navigator.geolocation) {
      this.locationError = true;
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => this.zone.run(() => {
        const location = L.latLng(coords.latitude, coords.longitude);
        this.map?.setView(location, 16);
        this.setLocation(location);
      }),
      () => this.zone.run(() => this.locationError = true),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  ngOnDestroy(): void {
    this.addressLookup?.unsubscribe();
    this.map?.remove();
    this.map = null;
  }

  private setLocation(location: L.LatLng): void {
    this.zone.run(() => {
      this.addressLookup?.unsubscribe();
      this.locationError = false;
      this.addressLookupError = false;
      this.addressLookupLoading = true;
      const selectedLocation: MapLocation = {
        latitude: location.lat,
        longitude: location.lng,
      };
      this.selectedLocation = selectedLocation;
      if (this.marker) {
        this.marker.setLatLng(location);
      } else {
        this.marker = L.circleMarker(location, {
          radius: 9,
          color: '#ffffff',
          weight: 3,
          fillColor: '#087e8b',
          fillOpacity: 1,
        }).addTo(this.map!);
      }
      this.locationSelected.emit(selectedLocation);
      this.addressLookup = this.addressService.reverseGeocode(
        location.lat,
        location.lng,
        this.languageService.currentLanguage,
      ).subscribe({
        next: (address) => this.zone.run(() => {
          const resolvedLocation = { ...selectedLocation, ...address };
          this.selectedLocation = resolvedLocation;
          this.addressLookupLoading = false;
          this.locationSelected.emit(resolvedLocation);
        }),
        error: () => this.zone.run(() => {
          this.addressLookupLoading = false;
          this.addressLookupError = true;
        }),
      });
    });
  }
}
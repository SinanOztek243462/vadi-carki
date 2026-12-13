# Vadi Çarkı — LoL 5'li Rastgele Rol & Şampiyon Seçici

League of Legends'taki tüm şampiyonları resmi Riot Data Dragon API üzerinden canlı olarak (isim, unvan, sınıf ve görselleriyle) çeken ve 5 oyuncu için rastgele rol + rastgele şampiyon ataması yapan web uygulaması.

## Özellikler

- **Canlı Data Dragon Verisi:** En güncel LoL yamasındaki tüm şampiyonları ve portre/ikon görsellerini doğrudan çeker; çevrimdışı fallback için önbelleğe alır.
- **5 Oyuncu Rastgele Dağıtım:** 5 oyuncuya benzersiz 5 rol (Üst Koridor, Orman, Orta Koridor, Nişancı, Destek) ve varsayılan olarak o role uygun meta şampiyonlar (isteğe bağlı olarak tam rastgele/kaos moduna geçilebilir) dağıtır.
- **Kilit & Tekil Yenileme:** Oyuncu isimlerini düzenleme, istenen oyuncunun rolünü veya şampiyonunu kilitleme ve tek bir oyuncunun şampiyonunu yenileme.
- **Şampiyon Havuzu & Yasaklama:** Tüm şampiyonları görselleriyle arayabilme, koridor rolü veya sınıf filtresi uygulayabilme ve istemediklerini havuzdan çıkarabilme.
- **Geçmiş & Discord Paylaşımı:** Son çekilişleri geri yükleme ve takımı Discord formatında panoya kopyalama.

## Çalıştırma

```bash
npm install
npm run dev
```

## Testler ve Üretim Derlemesi

```bash
npm test
npm run build
```

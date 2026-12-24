# Trimly

**Is your project heavier than it needs to be?** Paste a public GitHub link and Trimly shows which npm dependencies you could remove, with the line of code that proves it.

**Live:** https://trimly-5gwt.onrender.com (free hosting, the first visit can take about a minute). The interface is in Turkish.

![Trimly overview screen](public/preview.jpg)

## Why it exists
The [first version](https://github.com/aeroplein/Overengineering-Detector) scored a tech stack that you picked by hand, so the result was only as honest as the form. Trimly reads the repository instead.

- **Evidence over scores.** Where a package is used, the report shows the file, the line and the surrounding code.
- **No AI in the verdicts.** Fixed rules, so the same code always gets the same answer.
- **Nothing is executed.** The source is parsed, never run, and `npm install` is never called.
- **Explained on first visit.** A landing page and a six-step tour, because the tool did not explain itself.

It looks at the root `package.json` of public JavaScript and TypeScript repositories. It does not judge architecture, and tools such as [knip](https://knip.dev) go further on unused code.

Built with Node.js, Express, Babel's parser and plain HTML, CSS and JavaScript. No database.

Scope, use cases and diagrams: [requirements document](docs/REQUIREMENTS.md) (in Turkish).

## Çalıştırma
Node.js 22 ve üstü. `npm install && npm start`, sonra http://localhost:3002. Testler: `npm test`.

## Yayınlama (Render)
Kökteki `render.yaml` ücretsiz bir web servisi tanımlar: Render'da **New > Blueprint** ile bu depoyu seçin. Her yayında testler çalışır. Push sonrası kendiliğinden yayınlanması için Render hesabında GitHub bağlantısı gerekir; yoksa Render panelinden **Manual Deploy** ve blueprint için **Manual Sync** kullanın.

- Ücretsiz servis boşta kalınca uyur; ilk açılış yaklaşık bir dakika sürebilir.
- Sınırlar: kişi başı dakikada 10, toplamda 60 analiz; aynı anda 2 analiz.
- `TRUST_PROXY`: öndeki proxy sayısı (Render'da 3). Yerelde ayarlamayın.

## Genel bakış
Paket sayısı ve kurulum boyutu npm kayıtlarından hesaplanır; `npm install` çalıştırılmaz. Sayılar tahmindir: kilit dosyası ve peer bağımlılıklar hesaba katılmaz. `+` eksik veri demektir.

Alt klasör için `.../tree/dal/klasör` linki verilebilir.

## Kararlar (ilk eşleşen)
1. **İncele:** içe aktarım yok ve `scripts` içinde adı geçmiyor.
2. **Çıkarılabilir:** tüm kullanımlar Node'un kendi özelliğiyle birebir karşılanıyor (`uuid` v4, `node-fetch`, `mkdirp`, `rimraf`, `isarray`, `object-assign`, `has`, `hasown`, `strip-ansi`, `abort-controller`).
3. **İncele:** benzeri hazır ama davranışı farklı (`axios`, `request`, `dotenv`, `nodemon`, `chalk`, `glob`, `moment`, `lodash.isequal`, `left-pad`, `body-parser`).
4. **İncele:** adıyla içe aktarılan tek öğe, tek yerde kullanılıyor.
5. **Gerekli:** diğer her durum.

## Bilinen sınırlar
- Yalnızca herkese açık depolar, kökteki `package.json` ve `dependencies`.
- Monorepo (`workspaces`) desteklenmiyor.
- `.vue`, `.svelte`, `.astro`, bozuk ya da 1 MB üstü dosyalar okunmaz; raporda listelenir.
- Ayar dosyasında yalnızca metin olarak geçen paketler "kullanım bulunamadı" görünebilir.
- `node-fetch` karşılığı metin kontrolüne dayanır; yanıtı akış olarak kullanan kodu elle doğrulayın.
- Depodaki kod çalıştırılmaz.


# WhamiBot — WhatsApp Cloud API

Bot WhatsApp multi‑outils (météo, taux, traduction, wiki, définitions, lien, heure).

## Installation locale

```bash
npm i
cp .env.example .env
# Éditez .env: WHATSAPP_TOKEN, PHONE_NUMBER_ID, VERIFY_TOKEN
npm start
```

## Déploiement sur Render

1. Créez un nouveau service **Web Service** (Node).
2. Ajoutez les variables d'environnement:
   - `VERIFY_TOKEN=whamiverify`
   - `WHATSAPP_TOKEN=EAAG...`
   - `PHONE_NUMBER_ID=869189216274811` (ou le vôtre)
3. Le service exposera `https://<votre-app>.onrender.com`.
4. Dans Meta → **Webhooks (produit WhatsApp)**:
   - URL de rappel: `https://<votre-app>.onrender.com/webhook`
   - Vérifier le token: `whamiverify`
5. Cliquez **Vérifier et enregistrer**.

## Utilisation
Sur WhatsApp, envoyez:
- `weather Paris`
- `rate EUR XOF`
- `translate en Bonjour`
- `wiki Reims`
- `define amour`
- `shorten https://exemple.com`
- `time Europe/Paris`
- `ping`

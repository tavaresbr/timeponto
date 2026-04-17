# TimePonto

App mobile (React Native + Expo) para registro de ponto com geolocalização, autenticação e relatórios. Backend via **Firebase** (Firebase Auth + Firestore).

## Funcionalidades

- Autenticação com Firebase Auth (email/senha) e persistência local via AsyncStorage
- Registro de entrada/saída com GPS (expo-location) gravado no Firestore
- Tela inicial com relógio em tempo real e registros do dia
- Histórico agrupado por dia com total de horas trabalhadas
- Perfil do usuário com logout
- Regras de segurança do Firestore (`firestore.rules`) restringindo acesso ao próprio usuário

## Stack

- Expo SDK 51 + React Native 0.74
- Expo Router (file-based routing)
- TypeScript
- Firebase JS SDK (Auth + Firestore)
- expo-location (GPS)

## Setup do Firebase

1. Crie um projeto em [console.firebase.google.com](https://console.firebase.google.com).
2. Em **Authentication → Sign-in method**, habilite **Email/Password**.
3. Em **Firestore Database**, crie o banco (modo produção).
4. Em **Project settings → General → Your apps**, adicione um **Web app** e copie as credenciais.
5. Copie `.env.example` para `.env` e preencha:
   ```
   EXPO_PUBLIC_FIREBASE_API_KEY=...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   EXPO_PUBLIC_FIREBASE_APP_ID=...
   ```
6. Publique as regras de segurança:
   ```bash
   npx firebase deploy --only firestore:rules
   ```
   (ou cole o conteúdo de `firestore.rules` direto no console do Firestore)

## Como rodar

```bash
npm install
npm start
```

Escaneie o QR code com o app **Expo Go**, ou:

```bash
npm run ios       # iOS simulator
npm run android   # Android emulator
npm run web       # navegador
```

## Estrutura

```
app/                   # rotas do Expo Router
  (auth)/              # login e cadastro
  (app)/               # tabs: home, histórico, perfil
src/
  contexts/            # AuthContext (reage a onAuthStateChanged)
  services/
    firebase.ts        # inicialização do SDK (Auth + Firestore)
    auth.ts            # register/login/logout (Firebase Auth)
    punches.ts         # CRUD de pontos no Firestore
  types/               # tipos compartilhados
  theme.ts             # cores e espaçamentos
firestore.rules        # regras de segurança do Firestore
```

## Modelo de dados (Firestore)

- `users/{uid}`: `{ name, email, createdAt }`
- `punches/{autoId}`: `{ userId, type: 'in' | 'out', timestamp, latitude, longitude, accuracy, address }`

## Próximos passos sugeridos

- Cadastro de local da empresa e validação por geofence
- Exportar relatórios em PDF/CSV
- Notificações para lembrar de bater ponto
- Dashboard web (admin) usando o mesmo Firebase

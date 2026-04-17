# TimePonto

App mobile (React Native + Expo) para registro de ponto com geolocalização, autenticação de usuários e relatórios de horas trabalhadas.

## Funcionalidades

- Autenticação local (cadastro e login) com persistência em AsyncStorage
- Registro de entrada/saída com timestamp e GPS (expo-location)
- Tela inicial com relógio em tempo real e registros do dia
- Histórico agrupado por dia com total de horas trabalhadas
- Perfil do usuário com logout

## Stack

- Expo SDK 51 + React Native 0.74
- Expo Router (file-based routing)
- TypeScript
- AsyncStorage para persistência local
- expo-location para GPS

## Como rodar

```bash
npm install
npm start
```

Escaneie o QR code com o app **Expo Go** no seu celular, ou rode em um simulador:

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
  contexts/            # AuthContext
  services/            # auth, punches, storage
  types/               # tipos compartilhados
  theme.ts             # cores e espaçamentos
```

## Próximos passos sugeridos

- Substituir autenticação local por API (JWT) quando houver backend
- Exportar relatórios em PDF/CSV
- Validar perímetro por geofence (raio da empresa)
- Notificações para lembrar de bater ponto

// Development-configuratie (ng serve).
// De app roept een RELATIEF pad aan (/api/...). De Angular dev-server stuurt dat door
// via een proxy, zodat de browser nooit een andere origin ziet (dus geen CORS nodig):
//   npm start          -> proxy.conf.json      -> echte services (recipe-service op 8081)
//   npm run start:mock -> proxy.mock.conf.json -> mock-backend op 3000 (npm run mock)
// Zodra de gateway er is (week 12) wijzen alle paden in proxy.conf.json naar 8080.
export const environment = {
  production: false,
  apiUrl: '/api',
};

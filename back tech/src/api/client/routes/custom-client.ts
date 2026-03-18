export default {
  routes: [
    {
      method: 'POST',
      path: '/clients/login',
      handler: 'client.login',
      config: {
        auth: false,
      },
    },
  ],
};

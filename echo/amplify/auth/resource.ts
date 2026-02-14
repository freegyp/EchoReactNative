import { defineAuth, secret } from '@aws-amplify/backend';

/**
 * Define and configure your auth resource
 * @see https://docs.amplify.aws/gen2/build-a-backend/auth
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
    externalProviders: {
      google: {
        clientId: secret('google_client_id'),
        clientSecret: secret('google_client_secret'),
        scopes: ['email']
      },
      facebook: {
        clientId: secret('facebook_client_id'),
        clientSecret: secret('facebook_client_secret'),
        scopes: ['email']
      },
      callbackUrls: ["echo://callback/"],
      logoutUrls: ["echo://signout/"],
    }
  }
});

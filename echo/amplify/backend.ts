import { defineBackend } from '@aws-amplify/backend';
import { auth } from './auth/resource';
import { data } from './data/resource';

/**
 * @see https://docs.amplify.aws/react/build-a-backend/ to add storage, functions, and more
 */
const backend = defineBackend({
  auth,
  data,
});

backend.addOutput({
  custom: {
    EchoBackend: {
      endpoint: 'https://73xe38s74e.execute-api.us-east-1.amazonaws.com/dev', // ⚠️ 注意：这里最好写死 StageName (比如 Prod 或 dev)，或者用环境变量
      region: 'us-east-1',
      authorizationType: 'AMAZON_COGNITO_USER_POOLS',
    },
  },
});

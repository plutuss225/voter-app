import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.voterapp.mobile',
  appName: 'VoterApp',
  webDir: 'public',
  server: {
    url: 'https://voter-app-beta.vercel.app',
    cleartext: false,
  },
}

export default config

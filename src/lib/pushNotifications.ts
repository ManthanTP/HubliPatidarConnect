import { PushNotifications } from '@capacitor/push-notifications';
import { isNativeApp } from '@/lib/capacitor';
import { supabase } from '@/lib/supabase';

let registered = false;

export async function registerDevicePushToken(profileId: string): Promise<void> {
  if (!isNativeApp() || registered) return;
  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt') {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== 'granted') return;

    await PushNotifications.addListener('registration', (token) => {
      void supabase.from('device_tokens').upsert(
        {
          profile_id: profileId,
          token: token.value,
          platform: 'android',
        },
        { onConflict: 'profile_id,token' },
      );
    });

    await PushNotifications.register();
    registered = true;
  } catch {
    // Non-blocking if Firebase/FCM isn't configured in build environment
  }
}

export function resetPushRegistrationState(): void {
  registered = false;
}

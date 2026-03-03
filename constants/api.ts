import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';

const DEFAULT_BACKEND_PORT = '8000';

function extractHost(value?: string | null): string | null {
  if (!value) {
    return null;
  }

  const fromUrl = value.match(/^https?:\/\/([^/:]+)(?::\d+)?/);
  if (fromUrl?.[1]) {
    return fromUrl[1];
  }

  const fromHostPort = value.match(/^([^/:]+)(?::\d+)?$/);
  return fromHostPort?.[1] ?? null;
}

function isTunnelLikeHost(host: string): boolean {
  return host.includes('.expo.dev') || host.includes('.exp.direct') || host.includes('.exp.host');
}

function inferDevServerHost(): string | null {
  const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
  const hostFromScript = extractHost(scriptURL);
  if (hostFromScript) {
    return hostFromScript;
  }

  const hostUri = (Constants.expoConfig as { hostUri?: string } | null)?.hostUri;
  const hostFromExpoConfig = extractHost(hostUri);
  if (hostFromExpoConfig) {
    return hostFromExpoConfig;
  }

  const manifest2HostUri =
    (Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })
      ?.manifest2?.extra?.expoClient?.hostUri;
  const hostFromManifest2 = extractHost(manifest2HostUri);
  if (hostFromManifest2) {
    return hostFromManifest2;
  }

  const debuggerHost =
    (Constants as unknown as { manifest?: { debuggerHost?: string } })?.manifest?.debuggerHost;
  const hostFromDebugger = extractHost(debuggerHost);
  if (hostFromDebugger) {
    return hostFromDebugger;
  }

  return null;
}

export function getApiBaseUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  const host = inferDevServerHost();

  if (envUrl) {
    if (!__DEV__) {
      return envUrl;
    }

    const envHost = extractHost(envUrl);
    if (
      envHost &&
      host &&
      envHost !== host &&
      envHost !== 'localhost' &&
      envHost !== '127.0.0.1'
    ) {
      return `http://${host}:${DEFAULT_BACKEND_PORT}`;
    }

    return envUrl;
  }

  if (
    __DEV__ &&
    host &&
    host !== 'localhost' &&
    host !== '127.0.0.1' &&
    !isTunnelLikeHost(host)
  ) {
    return `http://${host}:${DEFAULT_BACKEND_PORT}`;
  }

  if (Platform.OS === 'android') {
    return `http://10.0.2.2:${DEFAULT_BACKEND_PORT}`;
  }

  return `http://localhost:${DEFAULT_BACKEND_PORT}`;
}

/**
 * Network Status Service for LifeLog360
 * Handles internet connectivity detection with NetInfo
 */

import NetInfo, {
    NetInfoState,
    NetInfoSubscription,
} from '@react-native-community/netinfo';
import type { NetworkStatus } from '../database/types';

// Current network status
let currentStatus: NetworkStatus = {
  isConnected: false,
  isInternetReachable: null,
  type: 'unknown',
};

// Listeners for network status changes
const listeners = new Set<(status: NetworkStatus) => void>();

// NetInfo subscription
let subscription: NetInfoSubscription | null = null;

/**
 * Convert NetInfo state to our NetworkStatus type
 */
function convertNetInfoState(state: NetInfoState): NetworkStatus {
  return {
    isConnected: state.isConnected ?? false,
    isInternetReachable: state.isInternetReachable,
    type: state.type,
  };
}

/**
 * Initialize network monitoring
 */
export function initNetworkMonitoring(): void {
  if (subscription) {
    return; // Already initialized
  }

  subscription = NetInfo.addEventListener((state) => {
    const newStatus = convertNetInfoState(state);
    const wasOffline = !currentStatus.isConnected;
    currentStatus = newStatus;

    console.log('[NetworkService] Status changed:', {
      isConnected: newStatus.isConnected,
      isInternetReachable: newStatus.isInternetReachable,
      type: newStatus.type,
    });

    // Notify all listeners
    listeners.forEach((listener) => listener(newStatus));

    // Log when coming back online
    if (wasOffline && newStatus.isConnected) {
      console.log('[NetworkService] Internet connection restored!');
    }
  });

  // Get initial state
  NetInfo.fetch().then((state) => {
    currentStatus = convertNetInfoState(state);
    console.log('[NetworkService] Initial status:', currentStatus);
  });
}

/**
 * Stop network monitoring
 */
export function stopNetworkMonitoring(): void {
  if (subscription) {
    subscription();
    subscription = null;
  }
}

/**
 * Get current network status
 */
export function getNetworkStatus(): NetworkStatus {
  return currentStatus;
}

/**
 * Check if currently online
 */
export function isOnline(): boolean {
  return currentStatus.isConnected && currentStatus.isInternetReachable !== false;
}

/**
 * Check if internet is reachable (stricter check)
 */
export async function checkInternetReachable(): Promise<boolean> {
  const state = await NetInfo.fetch();
  return state.isConnected === true && state.isInternetReachable === true;
}

/**
 * Add a listener for network status changes
 */
export function addNetworkListener(
  callback: (status: NetworkStatus) => void
): () => void {
  listeners.add(callback);
  
  // Immediately call with current status
  callback(currentStatus);
  
  // Return unsubscribe function
  return () => {
    listeners.delete(callback);
  };
}

/**
 * Wait for internet connection (with timeout)
 */
export async function waitForConnection(timeoutMs: number = 30000): Promise<boolean> {
  if (isOnline()) {
    return true;
  }

  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      removeListener();
      resolve(false);
    }, timeoutMs);

    const removeListener = addNetworkListener((status) => {
      if (status.isConnected && status.isInternetReachable !== false) {
        clearTimeout(timeout);
        removeListener();
        resolve(true);
      }
    });
  });
}

/**
 * Execute callback when internet becomes available
 */
export function onOnline(callback: () => void): () => void {
  let wasOffline = !isOnline();

  return addNetworkListener((status) => {
    const nowOnline = status.isConnected && status.isInternetReachable !== false;
    
    if (wasOffline && nowOnline) {
      callback();
    }
    
    wasOffline = !nowOnline;
  });
}

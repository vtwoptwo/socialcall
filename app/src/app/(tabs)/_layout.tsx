import { NativeTabs } from 'expo-router/native-tabs';
import { C } from '@/lib/theme';

// The system tab bar (UITabBarController on iOS, with its glass material on
// recent iOS versions), so switching tabs keeps each screen alive and feels
// like any other iPhone app.
// Review sits left of Home, but the app always opens on Home.
export const unstable_settings = { initialRouteName: 'home' };

export default function TabsLayout() {
  return (
    <NativeTabs tintColor={C.green} minimizeBehavior="onScrollDown">
      <NativeTabs.Trigger name="add">
        <NativeTabs.Trigger.Icon sf={{ default: 'plus.circle', selected: 'plus.circle.fill' }} />
        <NativeTabs.Trigger.Label>Review</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="circle">
        <NativeTabs.Trigger.Icon sf={{ default: 'person.2.wave.2', selected: 'person.2.wave.2.fill' }} />
        <NativeTabs.Trigger.Label>Circle</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="map">
        <NativeTabs.Trigger.Icon sf={{ default: 'map', selected: 'map.fill' }} />
        <NativeTabs.Trigger.Label>Map</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

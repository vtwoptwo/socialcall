import * as ImagePicker from 'expo-image-picker';

// Take one photo of the place with the system camera. Location and camera
// details are dropped (exif: false) and the image is shrunk before upload.
// Returns null if cancelled or there is no camera (the simulator).
export async function takePhoto(): Promise<{ uri: string } | { error: string } | null> {
  try {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return { error: 'Camera access is off. You can turn it on in Settings.' };
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6, exif: false, allowsEditing: false });
    if (r.canceled || !r.assets?.[0]) return null;
    return { uri: r.assets[0].uri };
  } catch {
    return { error: 'No camera on this device.' };
  }
}

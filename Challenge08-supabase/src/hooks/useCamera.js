import { useState } from 'react';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

// Basado en el hook de la Clase 08 (Camera.getPhoto)
export const useCamera = () => {
  const [photo, setPhoto] = useState(null);

  const takePhoto = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 80,
        width: 600,
        resultType: CameraResultType.Uri,
        source: CameraSource.Prompt, // el usuario elige: cámara o galería
        promptLabelHeader: 'Foto de perfil',
        promptLabelPhoto: 'Elegir de la galería',
        promptLabelPicture: 'Tomar foto',
        promptLabelCancel: 'Cancelar',
      });

      const resultado = { webPath: image.webPath, format: image.format };
      setPhoto(resultado.webPath);
      return resultado;
    } catch (err) {
      // Si el usuario cancela, no es un error
      if (/cancel/i.test(String(err?.message ?? err))) return null;
      throw err;
    }
  };

  return { photo, takePhoto };
};

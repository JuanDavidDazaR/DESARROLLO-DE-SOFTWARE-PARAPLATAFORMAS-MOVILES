import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useCamera } from './useCamera';

const BUCKET = 'avatars';

/**
 * Toma la foto, la sube al bucket `avatars` dentro de la carpeta del usuario
 * y guarda la URL pública en los metadatos del usuario (user_metadata.avatar_url).
 */
export const useAvatar = () => {
  const { user } = useAuth();
  const { takePhoto } = useCamera();

  const [avatarUrl, setAvatarUrl] = useState(user?.user_metadata?.avatar_url ?? null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const cambiarAvatar = async () => {
    setError(null);

    let foto;
    try {
      foto = await takePhoto();
    } catch (err) {
      setError('No se pudo abrir la cámara. Revisa los permisos.');
      return;
    }
    if (!foto) return; // el usuario canceló

    setUploading(true);
    try {
      // La foto llega como URI: se convierte a Blob para subirla
      const blob = await (await fetch(foto.webPath)).blob();
      const ext = foto.format || 'jpeg';
      const ruta = `${user.id}/avatar.${ext}`; // carpeta = id del usuario (lo exige la política)

      const { error: upError } = await supabase.storage
        .from(BUCKET)
        .upload(ruta, blob, { upsert: true, contentType: blob.type || `image/${ext}` });
      if (upError) throw upError;

      const { data } = supabase.storage.from(BUCKET).getPublicUrl(ruta);
      // ?v= evita que se muestre la imagen anterior guardada en caché
      const url = `${data.publicUrl}?v=${Date.now()}`;

      const { error: metaError } = await supabase.auth.updateUser({ data: { avatar_url: url } });
      if (metaError) throw metaError;

      setAvatarUrl(url);
    } catch (err) {
      setError('No se pudo subir la foto. Inténtalo de nuevo.');
    } finally {
      setUploading(false);
    }
  };

  return { avatarUrl, uploading, error, cambiarAvatar };
};

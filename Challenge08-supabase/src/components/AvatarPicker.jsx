import {
  IonAvatar,
  IonButton,
  IonIcon,
  IonItem,
  IonLabel,
  IonNote,
  IonSpinner,
} from '@ionic/react';
import { cameraOutline, personCircleOutline } from 'ionicons/icons';
import { useAuth } from '../context/AuthContext';
import { useAvatar } from '../hooks/useAvatar';

const AvatarPicker = () => {
  const { user } = useAuth();
  const { avatarUrl, uploading, error, cambiarAvatar } = useAvatar();

  const nombre = user?.user_metadata?.nombre || 'Usuario';

  return (
    <IonItem lines="full">
      <IonAvatar slot="start" style={{ width: 64, height: 64 }}>
        {avatarUrl ? (
          <img src={avatarUrl} alt="Avatar" />
        ) : (
          <IonIcon icon={personCircleOutline} style={{ width: '100%', height: '100%' }} color="medium" />
        )}
      </IonAvatar>

      <IonLabel>
        <h2>{nombre}</h2>
        <p>{user?.email}</p>
        {error && (
          <IonNote color="danger">
            <small>{error}</small>
          </IonNote>
        )}
      </IonLabel>

      <IonButton slot="end" fill="outline" size="small" onClick={cambiarAvatar} disabled={uploading}>
        {uploading ? <IonSpinner name="dots" /> : <IonIcon slot="icon-only" icon={cameraOutline} />}
      </IonButton>
    </IonItem>
  );
};

export default AvatarPicker;

import { useRef, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonListHeader,
  IonLabel,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonText,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonAlert,
} from '@ionic/react';
import { addOutline, logOutOutline } from 'ionicons/icons';

import AvatarPicker from '../components/AvatarPicker';
import TareaItem from '../components/TareaItem';
import { useAuth } from '../context/AuthContext';
import { useTareas } from '../hooks/useTareas';

const Tareas = () => {
  const { logout } = useAuth();
  const { tareas, loading, error, cargar, crear, completar, editar, borrar } = useTareas();

  const [titulo, setTitulo] = useState('');
  const [toast, setToast] = useState(null);
  const [presentAlert] = useIonAlert();
  const listRef = useRef(null);

  // Ejecuta una acción y muestra un mensaje si algo falla
  const ejecutar = async (accion, mensajeOk) => {
    try {
      await accion();
      if (mensajeOk) setToast(mensajeOk);
    } catch (err) {
      setToast('Ocurrió un error. Inténtalo de nuevo.');
    }
  };

  const handleCrear = async () => {
    const texto = titulo.trim();
    if (!texto) return;
    await ejecutar(() => crear(texto), 'Tarea creada');
    setTitulo('');
  };

  const handleEditar = (tarea) => {
    listRef.current?.closeSlidingItems();
    presentAlert({
      header: 'Editar tarea',
      inputs: [{ name: 'titulo', type: 'text', value: tarea.titulo, placeholder: 'Título' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (datos) => {
            const nuevo = datos.titulo?.trim();
            if (!nuevo) return false; // no cierra el alert si está vacío
            ejecutar(() => editar(tarea.id, nuevo), 'Tarea actualizada');
          },
        },
      ],
    });
  };

  const handleBorrar = (id) => {
    listRef.current?.closeSlidingItems();
    presentAlert({
      header: 'Borrar tarea',
      message: '¿Seguro que quieres borrar esta tarea?',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        { text: 'Borrar', role: 'destructive', handler: () => ejecutar(() => borrar(id), 'Tarea borrada') },
      ],
    });
  };

  const pendientes = tareas.filter((t) => !t.completada).length;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color="primary">
          <IonTitle>Mis tareas</IonTitle>
          <IonButtons slot="end">
            <IonButton onClick={logout} aria-label="Cerrar sesión">
              <IonIcon slot="icon-only" icon={logOutOutline} />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        {/* Arrastra hacia abajo para recargar */}
        <IonRefresher
          slot="fixed"
          onIonRefresh={async (e) => {
            await cargar();
            e.detail.complete();
          }}
        >
          <IonRefresherContent />
        </IonRefresher>

        {/* Foto de perfil con la cámara */}
        <AvatarPicker />

        {/* Crear tarea */}
        <IonItem>
          <IonInput
            label="Nueva tarea"
            labelPlacement="floating"
            value={titulo}
            onIonInput={(e) => setTitulo(e.detail.value ?? '')}
            onKeyUp={(e) => e.key === 'Enter' && handleCrear()}
          />
          <IonButton slot="end" onClick={handleCrear} disabled={!titulo.trim()}>
            <IonIcon slot="icon-only" icon={addOutline} />
          </IonButton>
        </IonItem>

        {error && (
          <IonText color="danger">
            <p className="ion-padding-horizontal">{error}</p>
          </IonText>
        )}

        {/* Lista en vivo */}
        {loading ? (
          <div className="ion-text-center ion-padding">
            <IonSpinner />
          </div>
        ) : (
          <IonList ref={listRef}>
            <IonListHeader>
              <IonLabel>
                {tareas.length} tareas · {pendientes} pendientes
              </IonLabel>
            </IonListHeader>

            {tareas.length === 0 && (
              <IonItem lines="none">
                <IonLabel color="medium">Aún no tienes tareas. ¡Crea la primera!</IonLabel>
              </IonItem>
            )}

            {tareas.map((t) => (
              <TareaItem
                key={t.id}
                tarea={t}
                onToggle={(id, valor) => ejecutar(() => completar(id, valor))}
                onEdit={handleEditar}
                onDelete={handleBorrar}
              />
            ))}
          </IonList>
        )}

        <IonToast
          isOpen={Boolean(toast)}
          message={toast ?? ''}
          duration={1800}
          position="bottom"
          onDidDismiss={() => setToast(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default Tareas;

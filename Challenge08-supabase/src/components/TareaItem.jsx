import {
  IonCheckbox,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonNote,
} from '@ionic/react';
import { createOutline, trashOutline } from 'ionicons/icons';

const TareaItem = ({ tarea, onToggle, onEdit, onDelete }) => {
  const fecha = new Date(tarea.created_at).toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
  });

  return (
    <IonItemSliding>
      <IonItem>
        <IonCheckbox
          slot="start"
          aria-label={`Completar ${tarea.titulo}`}
          checked={tarea.completada}
          onIonChange={(e) => {
            // Evita actualizar si el valor es el mismo (cambios que vienen de Realtime)
            if (e.detail.checked !== tarea.completada) onToggle(tarea.id, e.detail.checked);
          }}
        />
        <IonLabel
          style={{
            textDecoration: tarea.completada ? 'line-through' : 'none',
            opacity: tarea.completada ? 0.6 : 1,
          }}
        >
          {tarea.titulo}
        </IonLabel>
        <IonNote slot="end">{fecha}</IonNote>
      </IonItem>

      {/* Desliza hacia la izquierda para editar o borrar */}
      <IonItemOptions side="end">
        <IonItemOption color="primary" onClick={() => onEdit(tarea)}>
          <IonIcon slot="icon-only" icon={createOutline} />
        </IonItemOption>
        <IonItemOption color="danger" onClick={() => onDelete(tarea.id)}>
          <IonIcon slot="icon-only" icon={trashOutline} />
        </IonItemOption>
      </IonItemOptions>
    </IonItemSliding>
  );
};

export default TareaItem;

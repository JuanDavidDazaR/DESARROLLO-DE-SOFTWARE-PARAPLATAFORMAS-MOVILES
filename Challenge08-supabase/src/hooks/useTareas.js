import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

/**
 * CRUD de tareas (Clase 09) + lista en vivo con Realtime.
 * La lista se actualiza sola cuando la tabla cambia (aunque el cambio venga de otro dispositivo).
 */
export const useTareas = () => {
  const [tareas, setTareas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // READ
  const cargar = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('tareas')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) setError('No se pudieron cargar las tareas.');
    else setTareas(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    cargar();

    // REALTIME: suscripción a los cambios de la tabla
    const canal = supabase
      .channel('cambios-tareas')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tareas' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          // Se evita duplicar si la tarea ya se agregó localmente
          setTareas((t) => (t.some((x) => x.id === payload.new.id) ? t : [payload.new, ...t]));
        }
        if (payload.eventType === 'UPDATE') {
          setTareas((t) => t.map((x) => (x.id === payload.new.id ? payload.new : x)));
        }
        if (payload.eventType === 'DELETE') {
          setTareas((t) => t.filter((x) => x.id !== payload.old.id));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [cargar]);

  // CREATE
  const crear = async (titulo) => {
    const { data, error } = await supabase.from('tareas').insert({ titulo }).select().single();
    if (error) throw error;
    setTareas((t) => (t.some((x) => x.id === data.id) ? t : [data, ...t]));
  };

  // UPDATE: marcar como completada / pendiente
  const completar = async (id, valor) => {
    const { data, error } = await supabase
      .from('tareas')
      .update({ completada: valor })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    setTareas((t) => t.map((x) => (x.id === id ? data : x)));
  };

  // UPDATE: cambiar el título
  const editar = async (id, titulo) => {
    const { data, error } = await supabase
      .from('tareas')
      .update({ titulo })
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    setTareas((t) => t.map((x) => (x.id === id ? data : x)));
  };

  // DELETE
  const borrar = async (id) => {
    const { error } = await supabase.from('tareas').delete().eq('id', id);
    if (error) throw error;
    setTareas((t) => t.filter((x) => x.id !== id));
  };

  return { tareas, loading, error, cargar, crear, completar, editar, borrar };
};

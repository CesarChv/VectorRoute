/** Aviso efímero en la parte inferior del mapa. */
export default function Toast({ message }) {
  if (!message) return null;
  return <div className="toast">{message}</div>;
}

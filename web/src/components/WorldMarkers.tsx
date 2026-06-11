/** Ground grid so the zone is always visible even before models load */
export function WorldMarkers() {
  return <gridHelper args={[80, 40, '#3a5a40', '#2a4a30']} position={[0, 0.02, 0]} />;
}

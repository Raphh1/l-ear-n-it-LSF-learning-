import { InfoTile } from '@/components/arcade/InfoTile';

export function SignupTile() {
  return (
    <InfoTile color="green" kicker="Ton compte" title="C'est gratuit" href="/register" action="Créer mon compte">
      <p className="text-sm font-bold">Garde ta série, gagne des badges et grimpe au classement.</p>
    </InfoTile>
  );
}

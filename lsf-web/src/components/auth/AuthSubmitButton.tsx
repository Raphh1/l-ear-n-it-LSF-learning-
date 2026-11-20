import { SkewButton } from '@/components/arcade/SkewButton';

interface AuthSubmitButtonProps {
  isLoading: boolean;
  label: string;
  loadingLabel: string;
}

export function AuthSubmitButton({ isLoading, label, loadingLabel }: AuthSubmitButtonProps) {
  return (
    <SkewButton type="submit" disabled={isLoading} className="w-full">
      {isLoading ? loadingLabel : label}
    </SkewButton>
  );
}

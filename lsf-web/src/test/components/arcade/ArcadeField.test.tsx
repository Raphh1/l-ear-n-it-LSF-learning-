import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ArcadeField } from '@/components/arcade/ArcadeField';
import { FormMessage } from '@/components/arcade/FormMessage';

describe('ArcadeField', () => {
  it('ties the label to the input', () => {
    render(<ArcadeField id="email" label="Email" type="email" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('type', 'email');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('announces and links the error', () => {
    render(<ArcadeField id="password" label="Mot de passe" error="Mot de passe trop court" />);
    const input = screen.getByLabelText('Mot de passe');
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Mot de passe trop court');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', alert.id);
  });
});

describe('FormMessage', () => {
  it('announces errors as alerts', () => {
    render(<FormMessage tone="error">Identifiants invalides</FormMessage>);
    expect(screen.getByRole('alert')).toHaveTextContent('Identifiants invalides');
  });

  it('announces other messages politely', () => {
    render(<FormMessage tone="success">Lien envoyé</FormMessage>);
    expect(screen.getByRole('status')).toHaveTextContent('Lien envoyé');
  });
});

import { render, screen } from '@testing-library/react';
import App from '../App';

describe('App routing', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '#/';
  });

  test('redirects unauthenticated users to Login page', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /login/i })).toBeInTheDocument();
  });
});

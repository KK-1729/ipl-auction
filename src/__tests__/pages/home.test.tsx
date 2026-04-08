import { render, screen, fireEvent } from '@testing-library/react';
import LandingPage from '@/app/page';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

describe('LandingPage', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  test('renders without crashing', () => {
    render(<LandingPage />);
  });

  test('shows the IPL Auction heading', () => {
    render(<LandingPage />);
    expect(screen.getByText('IPL Auction')).toBeInTheDocument();
  });

  test('shows the tagline', () => {
    render(<LandingPage />);
    expect(
      screen.getByText(/host your own IPL-style cricket auction/i)
    ).toBeInTheDocument();
  });

  test('shows feature badges', () => {
    render(<LandingPage />);
    expect(screen.getByText('Real-time bidding')).toBeInTheDocument();
    expect(screen.getByText('Up to 8 teams')).toBeInTheDocument();
    expect(screen.getByText('Custom rosters')).toBeInTheDocument();
  });

  test('"Create New Auction →" button navigates to /create', () => {
    render(<LandingPage />);
    const createBtn = screen.getByRole('button', { name: /create new auction/i });
    fireEvent.click(createBtn);
    expect(mockPush).toHaveBeenCalledWith('/create');
  });

  test('join code input is present with correct placeholder', () => {
    render(<LandingPage />);
    expect(screen.getByPlaceholderText(/e\.g\. XKCD9/i)).toBeInTheDocument();
  });

  test('join input uppercases typed text', () => {
    render(<LandingPage />);
    const input = screen.getByPlaceholderText(/e\.g\. XKCD9/i);
    fireEvent.change(input, { target: { value: 'abc12' } });
    // The onChange handler calls setJoinCode(e.target.value.toUpperCase())
    // so the stored state becomes uppercase; re-render reflects it
    expect((input as HTMLInputElement).value).toBe('ABC12');
  });

  test('"Join" button is disabled when code is empty', () => {
    render(<LandingPage />);
    const joinBtn = screen.getByRole('button', { name: /^Join$/i });
    expect(joinBtn).toBeDisabled();
  });

  test('"Join" button becomes enabled after entering 4+ chars', () => {
    render(<LandingPage />);
    const input = screen.getByPlaceholderText(/e\.g\. XKCD9/i);
    fireEvent.change(input, { target: { value: 'ABCD1' } });
    const joinBtn = screen.getByRole('button', { name: /^Join$/i });
    expect(joinBtn).not.toBeDisabled();
  });

  test('"Join" button navigates to /join/[CODE]', () => {
    render(<LandingPage />);
    const input = screen.getByPlaceholderText(/e\.g\. XKCD9/i);
    fireEvent.change(input, { target: { value: 'ABC12' } });
    const joinBtn = screen.getByRole('button', { name: /^Join$/i });
    fireEvent.click(joinBtn);
    expect(mockPush).toHaveBeenCalledWith('/join/ABC12');
  });

  test('Enter key on input triggers join', () => {
    render(<LandingPage />);
    const input = screen.getByPlaceholderText(/e\.g\. XKCD9/i);
    fireEvent.change(input, { target: { value: 'XYZ99' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(mockPush).toHaveBeenCalledWith('/join/XYZ99');
  });

  test('shows "Create Auction" and "Join Auction" section headings', () => {
    render(<LandingPage />);
    expect(screen.getByText('Create Auction')).toBeInTheDocument();
    expect(screen.getByText('Join Auction')).toBeInTheDocument();
  });
});

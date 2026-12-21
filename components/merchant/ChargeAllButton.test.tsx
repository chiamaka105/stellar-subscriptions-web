import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ChargeAllButton from './ChargeAllButton';

type TxResult = { hash: string };

const mockRun = jest.fn();

jest.mock('@/hooks/useTx', () => ({
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockRun = vi.fn();
const mockCharge = vi.fn();

vi.mock('@/hooks/useWallet', () => ({
  useWallet: () => ({
    address: 'GADDRESS',
    isConnected: true,
  }),
}));

vi.mock('@/hooks/useLedger', () => ({
  useLedger: () => ({
    ledger: 12345,
  }),
}));

vi.mock('@/hooks/useTx', () => ({
  useTx: () => ({
    run: mockRun,
  }),
}));

describe('ChargeAllButton', () => {
  const subscriptions = [
    { id: 'sub-1', name: 'Subscription One' },
    { id: 'sub-2', name: 'Subscription Two' },
  ];

  beforeEach(() => {
    mockRun.mockReset();
  });

  it('reports a successful charge as charged', async () => {
    mockRun.mockResolvedValue({ hash: '0xabc123' } as TxResult);

    render(<ChargeAllButton subscriptions={subscriptions} />);

    fireEvent.click(screen.getByRole('button', { name: /charge all/i }));

    await waitFor(() => {
      expect(mockRun).toHaveBeenCalledTimes(subscriptions.length);
    });

    await waitFor(() => {
      expect(screen.getAllByText(/charged/i)).toHaveLength(subscriptions.length);
    });

    expect(screen.queryByText(/failed/i)).not.toBeInTheDocument();
  });

  it('reports a contract refusal as failed with the reason and does not count it as charged', async () => {
    mockRun.mockResolvedValue(null);

    render(<ChargeAllButton subscriptions={subscriptions} />);

    fireEvent.click(screen.getByRole('button', { name: /charge all/i }));

    await waitFor(() => {
      expect(mockRun).toHaveBeenCalledTimes(subscriptions.length);
    });

    await waitFor(() => {
      expect(screen.getAllByText(/failed/i)).toHaveLength(subscriptions.length);
    });

    expect(screen.queryByText(/charged/i)).not.toBeInTheDocument();
  });

  it('stops the run when the user declines the signature and marks remaining subscriptions as not attempted', async () => {
    mockRun.mockResolvedValueOnce(null);

    render(<ChargeAllButton subscriptions={subscriptions} />);

    fireEvent.click(screen.getByRole('button', { name: /charge all/i }));

    await waitFor(() => {
      expect(mockRun).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.getByText(/declined/i)).toBeInTheDocument();
    });

    expect(mockRun).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/charged/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/not attempted/i).length).toBeGreaterThan(0);
vi.mock('@/lib/contract', () => ({
  charge: (...args: unknown[]) => mockCharge(...args),
}));

import { ChargeAllButton } from './ChargeAllButton';

const subscriptions = [
  { id: 1, status: 'active', nextChargeAt: 1000, amount: '100' },
  { id: 2, status: 'active', nextChargeAt: 2000, amount: '200' },
  { id: 3, status: 'paused', nextChargeAt: 500, amount: '300' },
];

describe('ChargeAllButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRun.mockImplementation(async (fn: (ctx: unknown) => Promise<unknown>) => {
      return fn({});
    });
    mockCharge.mockResolvedValue(true);
  });

  it('shows the due count from the provided subscriptions', () => {
    render(
      <ChargeAllButton
        subscriptions={subscriptions}
        onCharged={vi.fn()}
      />
    );

    expect(screen.getByRole('button')).toHaveTextContent('2');
  });

  it('charges each due subscription and calls onCharged after the run', async () => {
    const onCharged = vi.fn();

    render(
      <ChargeAllButton
        subscriptions={subscriptions}
        onCharged={onCharged}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    const confirm = await screen.findByRole('button', { name: /confirm/i });
    fireEvent.click(confirm);

    await waitFor(() => {
      expect(mockCharge).toHaveBeenCalledTimes(2);
    });

    expect(mockCharge).toHaveBeenCalledWith(expect.anything(), 1);
    expect(mockCharge).toHaveBeenCalledWith(expect.anything(), 2);
    expect(mockCharge).not.toHaveBeenCalledWith(expect.anything(), 3);

    await waitFor(() => {
      expect(onCharged).toHaveBeenCalledTimes(1);
    });
  });

  it('reports a null result from tx.run as a skipped/failed charge rather than charged', async () => {
    const onCharged = vi.fn();
    mockRun.mockResolvedValue(null);

    render(
      <ChargeAllButton
        subscriptions={subscriptions}
        onCharged={onCharged}
      />
    );

    fireEvent.click(screen.getByRole('button'));

    const confirm = await screen.findByRole('button', { name: /confirm/i });
    fireEvent.click(confirm);

    await waitFor(() => {
      expect(onCharged).toHaveBeenCalledTimes(1);
    });

    expect(screen.queryByText(/charged/i)).not.toBeInTheDocument();
    expect(screen.getByText(/skipped|failed/i)).toBeInTheDocument();
  });
});
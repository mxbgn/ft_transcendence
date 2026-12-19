import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Wallet } from './wallet.entity';

/**
 * Internal backend service. Do not expose balance-changing methods directly
 * through an HTTP API. The caller must authorize the action and validate the
 * corresponding task/reservation, using the SAME database transaction.
 */
@Injectable()
export class WalletService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async createWallet(
    userId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<Wallet> {
    const wallet = new Wallet(userId);
    return this.repository(manager).save(wallet);
  }

  async getWalletById(
    walletId: string,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<Wallet | null> {
    return this.repository(manager)
      .createQueryBuilder('wallet')
      .where('wallet.walletId = :walletId', { walletId })
      .getOne();
  }

  async getWalletByUserId(
    userId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<Wallet | null> {
    return this.repository(manager)
      .createQueryBuilder('wallet')
      .where('wallet.userId = :userId', { userId })
      .getOne();
  }

  /**
   * Internal balance operation, not a complete task reservation.
   * The caller must create a unique reservation and update the task
   * in the same transaction. Propagate errors to trigger rollback.
   */
  async reserveFunds(userId: number, amount: number, manager: EntityManager): Promise<void> {
    const wallet = await this.lockWalletByUserId(userId, manager);
    wallet.lockFunds(amount);
    await this.repository(manager).save(wallet);
  }

  /** The caller must verify and close the specific active reservation. */
  async releaseFunds(userId: number, amount: number, manager: EntityManager): Promise<void> {
    const wallet = await this.lockWalletByUserId(userId, manager);
    wallet.unlockFunds(amount);
    await this.repository(manager).save(wallet);
  }

  /**
   * Internal payment primitive. This is NOT a complete payTask operation.
   * TaskService must obtain the payer, recipient and reward from trusted
   * persisted data, verify authorization and an active reservation, and
   * atomically record settlement before committing the transaction.
   */
  async transferLockedFunds(
    payerUserId: number,
    recipientUserId: number,
    amount: number,
    manager: EntityManager,
  ): Promise<void> {
    this.requireTransaction(manager);
    if (payerUserId === recipientUserId) {
      throw new Error('Payer and recipient must be different users');
    }

    // Lock in a consistent order to reduce the risk of deadlocks.
    const [firstId, secondId] = [payerUserId, recipientUserId].sort((a, b) => a - b);
    const first = await this.lockWalletByUserId(firstId, manager);
    const second = await this.lockWalletByUserId(secondId, manager);
    const payer = payerUserId === firstId ? first : second;
    const recipient = payerUserId === firstId ? second : first;

    payer.consumeLockedFunds(amount);
    recipient.credit(amount);
    await this.repository(manager).save([first, second]);
  }

  private repository(manager: EntityManager): Repository<Wallet> {
    return manager.getRepository(Wallet);
  }

  private requireTransaction(manager: EntityManager): void {
    if (!manager.queryRunner?.isTransactionActive) {
      throw new Error('An active database transaction is required');
    }
  }

  private async lockWalletByUserId(userId: number, manager: EntityManager): Promise<Wallet> {
    this.requireTransaction(manager);
    const wallet = await this.repository(manager)
      .createQueryBuilder('wallet')
      .where('wallet.userId = :userId', { userId })
      .setLock('pessimistic_write')
      .getOne();
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    return wallet;
  }

  // TODO: implement complete payTask(taskId, ...) after the Task and
  // reservation schemas and settlement rules have been agreed.
}

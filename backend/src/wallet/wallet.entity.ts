eimport { Check, Column, Entity, PrimaryGeneratedColumn } from "typeorm";

// PostgreSQL INTEGER is a signed 32-bit value.
const MAX_BALANCE = 2_147_483_647;

@Entity("wallets")
@Check("wallet_available_nonnegative", '"available_balance" >= 0')
@Check("wallet_locked_nonnegative", '"locked_balance" >= 0')
export class Wallet {
    @PrimaryGeneratedColumn("uuid", { name: "wallet_id" })
    private walletId?: string;

    // TODO: add the foreign key to User once its entity/schema is agreed.
    @Column("uuid", { name: "user_id", unique: true })
    private userId!: string;

    @Column("integer", { name: "available_balance", default: 0 })
    private availableBalance = 0;

    @Column("integer", { name: "locked_balance", default: 0 })
    private lockedBalance = 0;

    // TypeORM also constructs entities without arguments when loading them.
    constructor(userId?: string) {
        if (userId !== undefined) {
            this.userId = userId;
        }
    }

    getWalletId(): string | undefined {
        return this.walletId; // undefined until persisted
    }

    getUserId(): string {
        return this.userId;
    }

    getAvailableBalance(): number {
        return this.availableBalance;
    }

    getLockedBalance(): number {
        return this.lockedBalance;
    }

    getTotalBalance(): number {
        return this.availableBalance + this.lockedBalance;
    }

    hasSufficientFunds(amount: number): boolean {
        Wallet.validateAmount(amount);
        return this.availableBalance >= amount;
    }

    credit(amount: number): void {
        Wallet.validateAmount(amount);
        Wallet.validateBalance(this.availableBalance + amount);
        this.availableBalance += amount;
    }

    debit(amount: number): void {
        if (!this.hasSufficientFunds(amount)) {
            throw new RangeError("Insufficient available funds");
        }
        this.availableBalance -= amount;
    }

    lockFunds(amount: number): void {
        if (!this.hasSufficientFunds(amount)) {
            throw new RangeError("Insufficient available funds");
        }
        Wallet.validateBalance(this.lockedBalance + amount);
        this.availableBalance -= amount;
        this.lockedBalance += amount;
    }

    unlockFunds(amount: number): void {
        Wallet.validateAmount(amount);
        if (this.lockedBalance < amount) {
            throw new RangeError("Insufficient locked funds");
        }
        Wallet.validateBalance(this.availableBalance + amount);
        this.lockedBalance -= amount;
        this.availableBalance += amount;
    }

    consumeLockedFunds(amount: number): void {
        Wallet.validateAmount(amount);
        if (this.lockedBalance < amount) {
            throw new RangeError("Insufficient locked funds");
        }
        this.lockedBalance -= amount;
    }

    private static validateAmount(amount: number): void {
        if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_BALANCE) {
            throw new RangeError("Amount must be a positive PostgreSQL integer");
        }
    }

    private static validateBalance(balance: number): void {
        if (!Number.isSafeInteger(balance) || balance < 0 || balance > MAX_BALANCE) {
            throw new RangeError("Balance is outside the supported range");
        }
    }
}

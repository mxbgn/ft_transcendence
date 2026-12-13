import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const mockRepository = {
    findOneBy: jest.fn(),
    save: jest.fn((user: User) => Promise.resolve(user)),
    find: jest.fn(),
    create: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  describe('createUser', () => {
    it('saves the created entity and returns the generated ID', async () => {
      const input = {
        email: 'alex@example.com',
        displayName: 'Alex',
        passwordHash: 'test-hash',
      };
      const entity = Object.assign(new User(), input);
      const saved = Object.assign(new User(), input, { id: 7 });
      mockRepository.create.mockReturnValueOnce(entity);
      mockRepository.save.mockResolvedValueOnce(saved);

      await expect(service.createUser(input)).resolves.toEqual(saved);
      expect(mockRepository.create).toHaveBeenCalledWith(input);
      expect(mockRepository.save).toHaveBeenCalledWith(entity);
    });
  });

  describe('findAll', () => {
    it('returns all users', async () => {
      const users = [{ id: 1 }, { id: 2 }];
      mockRepository.find.mockResolvedValueOnce(users);

      await expect(service.findAll()).resolves.toEqual(users);
    });

    it('returns an empty list when there are no users', async () => {
      mockRepository.find.mockResolvedValueOnce([]);

      await expect(service.findAll()).resolves.toEqual([]);
    });
  });

  describe('findById', () => {
    it('looks up the requested ID', async () => {
      const user = { id: 7, displayName: 'Alex' };
      mockRepository.findOneBy.mockResolvedValueOnce(user);

      await expect(service.findById(7)).resolves.toEqual(user);
      expect(mockRepository.findOneBy).toHaveBeenCalledWith({ id: 7 });
    });

    it('returns null for an unknown ID', async () => {
      mockRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.findById(999)).resolves.toBeNull();
    });
  });

  describe('findByEmail', () => {
    it('looks up the requested email', async () => {
      const user = { id: 7, email: 'alex@example.com' };
      mockRepository.findOneBy.mockResolvedValueOnce(user);

      await expect(service.findByEmail(user.email)).resolves.toEqual(user);
      expect(mockRepository.findOneBy).toHaveBeenCalledWith({ email: user.email });
    });

    it('returns null for an unknown email', async () => {
      mockRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.findByEmail('unknown@example.com')).resolves.toBeNull();
    });
  });

  describe('updateUser', () => {
    it('should update displayName and preserve email', async () => {
      mockRepository.findOneBy.mockResolvedValueOnce({
        id: 1,
        email: 'alex@example.com',
        displayName: 'Alex',
      });

      const result = await service.updateUser(1, {
        displayName: 'Sam',
      });

      expect(result.displayName).toBe('Sam');
      expect(result.email).toBe('alex@example.com');
      expect(mockRepository.findOneBy).toHaveBeenCalledWith({ id: 1 });
      expect(mockRepository.save).toHaveBeenCalledTimes(1);
    });

    it('updates email and both names together while preserving the display name', async () => {
      mockRepository.findOneBy.mockResolvedValueOnce({
        id: 7,
        email: 'old@example.com',
        firstName: null,
        lastName: null,
        displayName: 'Alex',
      });
      const changes = { email: 'new@example.com', firstName: 'Alex', lastName: 'Lee' };

      await service.updateUser(7, changes);

      expect(mockRepository.save).toHaveBeenCalledWith({ id: 7, displayName: 'Alex', ...changes });
    });

    it('clears names when explicitly set to null', async () => {
      mockRepository.findOneBy.mockResolvedValueOnce({ id: 7, firstName: 'Alex', lastName: 'Lee' });

      const result = await service.updateUser(7, { firstName: null, lastName: null });

      expect(result).toMatchObject({ firstName: null, lastName: null });
    });

    it('should throw NotFoundException if user does not exist', async () => {
      mockRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(service.updateUser(999, { displayName: 'Sam' })).rejects.toThrow(
        NotFoundException,
      );

      expect(mockRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('deleteUser', () => {
    it('deletes the requested user', async () => {
      mockRepository.delete.mockResolvedValueOnce({ affected: 1 });

      await expect(service.deleteUser(7)).resolves.toBeUndefined();
      expect(mockRepository.delete).toHaveBeenCalledWith(7);
    });

    it('throws when no row was deleted', async () => {
      mockRepository.delete.mockResolvedValueOnce({ affected: 0 });

      await expect(service.deleteUser(999)).rejects.toThrow(NotFoundException);
    });
  });
});

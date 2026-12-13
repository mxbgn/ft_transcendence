import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { toUserResponse, UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('UsersController', () => {
  let controller: UsersController;
  const service = {
    findAll: jest.fn(),
    findById: jest.fn(),
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
  };
  const profile = {
    id: 7,
    email: 'alex@example.com',
    firstName: 'Alex',
    lastName: null,
    displayName: 'Alex',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    offeredTaskIds: [1, 2],
    acceptedTaskIds: [3],
  };
  const user = { ...profile, passwordHash: 'test-hash' };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [{ provide: UsersService, useValue: service }],
    }).compile();

    controller = module.get(UsersController);
  });

  it('omits the password hash even when the entity includes it', () => {
    expect(toUserResponse(user)).not.toHaveProperty('passwordHash');
  });

  it('maps every user in the list to a response', async () => {
    const second = { ...profile, id: 8, email: 'sam@example.com', displayName: 'Sam' };
    service.findAll.mockResolvedValueOnce([user, { ...second, passwordHash: 'other-hash' }]);

    await expect(controller.findAll()).resolves.toStrictEqual([profile, second]);
  });

  it('returns the requested user profile', async () => {
    service.findById.mockResolvedValueOnce(user);

    await expect(controller.findById(7)).resolves.toStrictEqual(profile);
    expect(service.findById).toHaveBeenCalledWith(7);
  });

  it('throws NotFoundException for a missing user', async () => {
    service.findById.mockResolvedValueOnce(null);

    await expect(controller.findById(999)).rejects.toThrow(NotFoundException);
  });

  it('forwards the full update and returns the updated profile', async () => {
    const changes = {
      email: 'sam@example.com',
      displayName: 'Sam',
      firstName: null,
      lastName: 'Lee',
    };
    service.updateUser.mockResolvedValueOnce({ ...user, ...changes });

    await expect(controller.updateUser(7, changes)).resolves.toStrictEqual({
      ...profile,
      ...changes,
    });
    expect(service.updateUser).toHaveBeenCalledWith(7, changes);
  });

  it('deletes the requested user and returns no content', async () => {
    service.deleteUser.mockResolvedValueOnce(undefined);

    await expect(controller.deleteUser(7)).resolves.toBeUndefined();
    expect(service.deleteUser).toHaveBeenCalledWith(7);
  });
});

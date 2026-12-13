import { validate } from 'class-validator';
import { UpdateUserRequestDto } from './update-user-request.dto';

describe('UpdateUserRequestDto', () => {
  it.each([
    {},
    { email: 'alex@example.com' },
    { displayName: 'Sam' },
    { firstName: 'Alex', lastName: 'Lee' },
    { firstName: null },
    { lastName: null },
  ])('accepts %j', async (input) => {
    const dto = Object.assign(new UpdateUserRequestDto(), input);

    await expect(validate(dto)).resolves.toEqual([]);
  });

  it.each([
    ['email', 'invalid'],
    ['email', null],
    ['displayName', 123],
    ['displayName', null],
    ['firstName', 123],
    ['lastName', false],
  ])('rejects %s set to %j', async (field, value) => {
    const dto = Object.assign(new UpdateUserRequestDto(), { [field]: value });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toEqual([field]);
  });
});

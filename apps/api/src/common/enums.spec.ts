import { ApprovalStatus, Role, TargetType } from '@kampus/shared';
import * as prismaEnums from '../generated/prisma/enums.js';

/**
 * Prisma enum'ları (base.prisma) ile packages/shared enum'ları birebir aynı olmalı.
 * Bu test kırılıyorsa iki dosyadan biri güncellenmemiştir.
 */
describe('ortak enum eşleşmesi', () => {
  const sorted = (values: object): string[] => Object.values(values).map(String).sort();

  it('Role', () => {
    expect(sorted(prismaEnums.Role)).toEqual(sorted(Role));
  });

  it('ApprovalStatus', () => {
    expect(sorted(prismaEnums.ApprovalStatus)).toEqual(sorted(ApprovalStatus));
  });

  it('TargetType', () => {
    expect(sorted(prismaEnums.TargetType)).toEqual(sorted(TargetType));
  });
});

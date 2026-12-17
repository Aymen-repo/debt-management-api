import prisma from "../config/database.js";

function contactSnapshot(contact) {
  if (!contact) return null;
  return {
    id: contact.id,
    ownerId: contact.ownerId,
    fullName: contact.fullName,
    phone: contact.phone,
    email: contact.email,
    deletedAt: contact.deletedAt?.toISOString() ?? null,
    createdAt: contact.createdAt?.toISOString() ?? null,
    updatedAt: contact.updatedAt?.toISOString() ?? null,
  };
}

async function addContactAudit(tx, userId, contactId, action, oldValue, newValue) {
  await tx.auditLog.create({
    data: { userId, entityType: "CONTACT", entityId: contactId, action, oldValue, newValue },
  });
}

export async function createContact(ownerId, data) {
  return prisma.$transaction(async (tx) => {
    const contact = await tx.contact.create({ data: { ...data, ownerId } });
    await addContactAudit(tx, ownerId, contact.id, "CREATE", null, contactSnapshot(contact));
    return contact;
  });
}

export async function getContacts(ownerId) {
  return prisma.contact.findMany({
    where: { ownerId, deletedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

export async function getContactById(ownerId, contactId) {
  return prisma.contact.findFirst({
    where: { id: contactId, ownerId, deletedAt: null },
  });
}

export async function updateContact(ownerId, contactId, data) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.contact.findFirst({
      where: { id: contactId, ownerId, deletedAt: null },
    });
    if (!existing) return null;

    const updated = await tx.contact.update({
      where: { id: contactId },
      data,
    });

    await addContactAudit(
      tx, ownerId, contactId, "UPDATE",
      contactSnapshot(existing), contactSnapshot(updated)
    );
    return updated;
  });
}

export async function archiveContact(ownerId, contactId) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.contact.findFirst({
      where: { id: contactId, ownerId, deletedAt: null },
    });
    if (!existing) return false;

    const archived = await tx.contact.update({
      where: { id: contactId },
      data: { deletedAt: new Date() },
    });

    await addContactAudit(
      tx, ownerId, contactId, "ARCHIVE",
      contactSnapshot(existing), contactSnapshot(archived)
    );
    return true;
  });
}

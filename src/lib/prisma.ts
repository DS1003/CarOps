import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
    const baseClient = new PrismaClient({
        log:
            process.env.NODE_ENV === 'development'
                ? [
                      { emit: 'event', level: 'warn' },
                      { emit: 'event', level: 'error' },
                  ]
                : [{ emit: 'event', level: 'error' }],
    });

    baseClient.$on('warn', (e) => {
        console.warn('[Prisma Warn]', e.message);
    });

    baseClient.$on('error', (e) => {
        // Neon/PgBouncer closes idle pooled connections automatically; ignore harmless idle-close noise
        if (e.message?.includes('kind: Closed')) {
            return;
        }
        console.error('[Prisma Error]', e.message);
    });

    return baseClient.$extends({
        query: {
            $allModels: {
                async $allOperations({ query, args, model, operation }: any) {
                    let attempts = 0;
                    while (true) {
                        try {
                            return await query(args);
                        } catch (error: any) {
                            attempts++;
                            const isTransient =
                                error?.code === 'P1001' ||
                                error?.code === 'P1002' ||
                                error?.code === 'P1017' ||
                                (typeof error?.message === 'string' &&
                                    (error.message.includes("Can't reach database server") ||
                                        error.message.includes("Connection terminated") ||
                                        error.message.includes("closed the connection") ||
                                        error.message.includes("kind: Closed") ||
                                        error.message.includes("connection closed") ||
                                        error.message.includes("Connection reset") ||
                                        error.message.includes("ECONNRESET")));

                            if (isTransient && attempts <= 3) {
                                console.warn(
                                    `[Neon DB Auto-Wakeup] Reprise sur veille pour ${model}.${operation} (tentative ${attempts}/3)...`
                                );
                                await new Promise((r) => setTimeout(r, 1000 * attempts));
                                continue;
                            }
                            throw error;
                        }
                    }
                },
            },
        },
    }) as unknown as PrismaClient;
}

export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

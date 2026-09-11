import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Session, SessionStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';

@Injectable()
export class SessionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateSessionDto) {
    if (await this.findActiveRecord(userId))
      throw new ConflictException('Finish the active session first');
    const session = await this.prisma.session.create({
      data: { ...dto, title: dto.title.trim(), userId },
    });
    return this.present(session);
  }

  async findAll(userId: string) {
    await this.normalizeActive(userId);
    const sessions = await this.prisma.session.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return sessions.map((session) => this.present(session));
  }

  async findActive(userId: string) {
    const session = await this.normalizeActive(userId);
    return session ? this.present(session) : null;
  }

  async findOne(userId: string, id: string) {
    const session = await this.owned(userId, id);
    return this.present(await this.normalize(session));
  }

  async start(userId: string, id: string) {
    const session = await this.owned(userId, id);
    this.expect(session, SessionStatus.IDLE, 'Only an idle session can start');
    const active = await this.findActiveRecord(userId);
    if (active && active.id !== id)
      throw new ConflictException('Finish the active session first');
    return this.present(
      await this.prisma.session.update({
        where: { id },
        data: { status: SessionStatus.RUNNING, startedAt: new Date() },
      }),
    );
  }

  async pause(userId: string, id: string) {
    const session = await this.normalize(await this.owned(userId, id));
    this.expect(
      session,
      SessionStatus.RUNNING,
      'Only a running session can pause',
    );
    return this.present(
      await this.prisma.session.update({
        where: { id },
        data: { status: SessionStatus.PAUSED, pausedAt: new Date() },
      }),
    );
  }

  async resume(userId: string, id: string) {
    const session = await this.owned(userId, id);
    this.expect(
      session,
      SessionStatus.PAUSED,
      'Only a paused session can resume',
    );
    const pausedFor = Date.now() - session.pausedAt!.getTime();
    return this.present(
      await this.prisma.session.update({
        where: { id },
        data: {
          status: SessionStatus.RUNNING,
          pausedAt: null,
          pausedMilliseconds: session.pausedMilliseconds + pausedFor,
        },
      }),
    );
  }

  async finish(userId: string, id: string) {
    const session = await this.normalize(await this.owned(userId, id));
    if (
      session.status !== SessionStatus.RUNNING &&
      session.status !== SessionStatus.PAUSED
    ) {
      throw new ConflictException('Only an active session can finish');
    }
    return this.present(
      await this.prisma.session.update({
        where: { id },
        data: {
          status: SessionStatus.FINISHED,
          completedAt: new Date(),
          pausedAt: null,
        },
      }),
    );
  }

  private async owned(userId: string, id: string) {
    const session = await this.prisma.session.findFirst({
      where: { id, userId },
    });
    if (!session) throw new NotFoundException('Session not found');
    return session;
  }

  private findActiveRecord(userId: string) {
    return this.prisma.session.findFirst({
      where: {
        userId,
        status: { in: [SessionStatus.RUNNING, SessionStatus.PAUSED] },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async normalizeActive(userId: string) {
    const active = await this.findActiveRecord(userId);
    return active ? this.normalize(active) : null;
  }

  private async normalize(session: Session) {
    if (session.status !== SessionStatus.RUNNING || this.remaining(session) > 0)
      return session;
    return this.prisma.session.update({
      where: { id: session.id },
      data: {
        status: SessionStatus.FINISHED,
        completedAt: this.deadline(session),
      },
    });
  }

  private expect(session: Session, status: SessionStatus, message: string) {
    if (session.status !== status) throw new ConflictException(message);
  }

  private remaining(session: Session) {
    if (!session.startedAt) return session.duration;
    if (session.status === SessionStatus.FINISHED) return 0;
    const until =
      session.status === SessionStatus.PAUSED && session.pausedAt
        ? session.pausedAt.getTime()
        : Date.now();
    return Math.max(
      0,
      Math.ceil(
        (session.duration * 1000 -
          (until - session.startedAt.getTime() - session.pausedMilliseconds)) /
          1000,
      ),
    );
  }

  private deadline(session: Session) {
    return new Date(
      session.startedAt!.getTime() +
        session.duration * 1000 +
        session.pausedMilliseconds,
    );
  }

  private present(session: Session) {
    return { ...session, remainingSeconds: this.remaining(session) };
  }
}

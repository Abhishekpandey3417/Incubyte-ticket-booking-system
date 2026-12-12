import type { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import type {
  CreateEventInput,
  EventFilterInput,
  UpdateEventInput
} from '../validators/event.validator';

export class EventController {
  constructor(private readonly eventService: EventService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const events = await this.eventService.listEvents(req.query as unknown as EventFilterInput);
    res.status(200).json({
      success: true,
      data: events
    });
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.createEvent(req.body as CreateEventInput);
    res.status(201).json({
      success: true,
      data: event
    });
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.getEventById(req.params.id);
    res.status(200).json({
      success: true,
      data: event
    });
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const event = await this.eventService.updateEvent(req.params.id, req.body as UpdateEventInput);
    res.status(200).json({
      success: true,
      data: event
    });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.eventService.deleteEvent(req.params.id);
    res.status(200).json({
      success: true,
      data: { message: 'Event deleted successfully' }
    });
  };
}

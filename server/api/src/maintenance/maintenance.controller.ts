import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { MaintenanceService } from './maintenance.service';
import {
  CreateMaintenanceTaskDto,
  UpdateMaintenanceAssignmentDto,
  UpdateMaintenanceStatusDto,
} from './dto';
import { MaintenanceTaskPriority, MaintenanceTaskStatus } from '../generated/prisma';

@ApiTags('Hotel Maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/maintenance/tasks')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get()
  @ApiOperation({
    summary: 'List maintenance tasks for a hotel',
    description:
      'Hotel managers can view all maintenance tasks. Other hotel staff can view tasks assigned to them.',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('status') status?: MaintenanceTaskStatus,
    @Query('priority') priority?: MaintenanceTaskPriority,
    @Query('roomId', new ParseUUIDPipe({ optional: true })) roomId?: string,
  ) {
    return this.maintenanceService.findAll(user.id, hotelId, {
      status,
      priority,
      roomId,
    });
  }

  @Post()
  @ApiOperation({
    summary: 'Create a hotel room maintenance task',
    description:
      'Hotel owners and managers can report and schedule maintenance for rooms in their hotel.',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: CreateMaintenanceTaskDto,
  ) {
    return this.maintenanceService.create(user.id, hotelId, input);
  }

  @Get(':taskId/events')
  @ApiOperation({ summary: 'Get maintenance task activity history' })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  @ApiParam({ name: 'taskId', description: 'Maintenance task UUID' })
  findTaskEvents(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.maintenanceService.findTaskEvents(user.id, hotelId, taskId);
  }

  @Get(':taskId')
  @ApiOperation({
    summary: 'Get maintenance task details',
    description: 'Returns a maintenance task belonging to the selected hotel.',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  @ApiParam({ name: 'taskId', description: 'Maintenance task UUID' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.maintenanceService.findOne(user.id, hotelId, taskId);
  }

  @Patch(':taskId/assignment')
  @ApiOperation({
    summary: 'Assign or unassign a maintenance employee',
    description:
      'Hotel owners and managers can assign an active hotel employee. Send assignedToUserId as null to remove an assignment.',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  @ApiParam({ name: 'taskId', description: 'Maintenance task UUID' })
  updateAssignment(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() input: UpdateMaintenanceAssignmentDto,
  ) {
    if (input.assignedToUserId === undefined) {
      throw new BadRequestException(
        'assignedToUserId is required. Send a UUID to assign an employee or null to remove the assignment.',
      );
    }

    return this.maintenanceService.updateAssignment(user.id, hotelId, taskId, input);
  }

  @Patch(':taskId/status')
  @ApiOperation({
    summary: 'Update maintenance task status',
    description:
      'The assigned employee or a hotel manager can start or complete a task. Only hotel managers can cancel tasks.',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  @ApiParam({ name: 'taskId', description: 'Maintenance task UUID' })
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() input: UpdateMaintenanceStatusDto,
  ) {
    return this.maintenanceService.updateStatus(user.id, hotelId, taskId, input);
  }
}

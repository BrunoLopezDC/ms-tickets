import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  async getTickets() {
    return this.appService.getTickets();
  }

  @Get(':id')
  async getTicketById(@Param('id') id: string) {
    return this.appService.getTicketById(Number(id));
  }

  @Post()
  async crearTicket(@Body() body: any) {
    return this.appService.crearTicket(body);
  }

  @Put(':id')
  async editarTicket(@Param('id') id: string, @Body() body: any) {
    return this.appService.editarTicket(Number(id), body);
  }

  @Delete(':id')
  async eliminarTicket(@Param('id') id: string) {
    return this.appService.eliminarTicket(Number(id));
  }

}
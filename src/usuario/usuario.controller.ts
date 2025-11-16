import { Controller, Post, Body, Patch, Get, Param } from '@nestjs/common';
import { UsuarioService } from './usuario.service';

@Controller('usuario')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Post('login')
  async login(@Body() body: { email: string; senha: string }) {
    const usuario = await this.usuarioService.validateLogin(body.email, body.senha);
    if (!usuario) {
      return { success: false, message: 'Credenciais inválidas' };
    }
    // Retorne apenas dados seguros
    return { success: true, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, role: usuario.role } };
  }

  @Post('cadastro')
  async cadastro(@Body() body: { nome: string; email: string; senha: string; telefone?: string; data_cadastro?: string }) {
    const exists = await this.usuarioService.findByEmail(body.email);
    if (exists) {
      return { success: false, message: 'Email já cadastrado' };
    }
    const usuario = await this.usuarioService.create(body);
    return { success: true, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, role: usuario.role } };
  }

  @Patch('telefone')
  async updateTelefone(@Body() body: { id: number; telefone?: string }) {
    const usuario = await this.usuarioService.update(body.id, { telefone: body.telefone });
    if (!usuario) return { success: false, message: 'Usuário não encontrado' };
    // return safe user object
    return { success: true, usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, telefone: usuario.telefone } };
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    const usuario = await this.usuarioService.findById(Number(id));
    if (!usuario) return { success: false, message: 'Usuário não encontrado' };
    return { success: true, usuario };
  }
}

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Get()
  async findAll() {
    const usuarios = await this.usuarioService.findAll();
    return usuarios;
  }
}

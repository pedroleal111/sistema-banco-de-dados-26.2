package br.uema.equipamentos.security;

public record AuthenticatedUser(
        int idUsuario,
        String nome,
        String email,
        String perfil
) {
    public boolean isAdmin() {
        return "ADMINISTRADOR".equals(perfil);
    }

    public boolean isTi() {
        return "RESPONSAVEL_TI".equals(perfil);
    }

    public boolean isProfessor() {
        return "PROFESSOR".equals(perfil);
    }
}

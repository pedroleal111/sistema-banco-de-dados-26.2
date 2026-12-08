package br.uema.equipamentos.exception;

import org.springframework.dao.DataAccessException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.sql.SQLException;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<Map<String, String>> handleBusiness(BusinessException ex) {
        return ResponseEntity.status(ex.getStatus()).body(Map.of("erro", ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .orElse("Dados invalidos na requisicao.");
        return ResponseEntity.badRequest().body(Map.of("erro", msg));
    }

    @ExceptionHandler(DuplicateKeyException.class)
    public ResponseEntity<Map<String, String>> handleDuplicate(DuplicateKeyException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("erro", "Ja existe um registro cadastrado com este identificador unico (e-mail, nome, codigo ou patrimonio)."));
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, String>> handleDataAccess(DataAccessException ex) {
        SQLException sqlEx = findSqlException(ex);
        if (sqlEx != null) {
            // SIGNAL SQLSTATE '45000' disparado pelas Triggers e Stored Procedures do MySQL!
            if ("45000".equals(sqlEx.getSQLState())) {
                return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                        .body(Map.of("erro", sqlEx.getMessage()));
            }
            // Violacao de chave estrangeira ON DELETE RESTRICT (1451)
            if (sqlEx.getErrorCode() == 1451) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("erro", "Nao e possivel remover este registro pois ele possui vinculos ativos no banco de dados (integridade referencial ON DELETE RESTRICT)."));
            }
            // Violacao de CHECK constraint no MySQL 8.0 (3819)
            if (sqlEx.getErrorCode() == 3819) {
                return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                        .body(Map.of("erro", "Restricao CHECK do banco violada: verifique se o horario de devolucao prevista e posterior ao horario de saida."));
            }
        }
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("erro", "Erro ao executar operacao no banco de dados: " + ex.getMostSpecificCause().getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> handleGeneric(Exception ex) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("erro", "Erro inesperado no servidor: " + ex.getMessage()));
    }

    private SQLException findSqlException(Throwable t) {
        Throwable curr = t;
        while (curr != null) {
            if (curr instanceof SQLException sqle) {
                return sqle;
            }
            curr = curr.getCause();
        }
        return null;
    }
}

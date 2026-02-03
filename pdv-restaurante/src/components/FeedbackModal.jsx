// components/FeedbackModal.jsx

import React, { useEffect } from 'react';
import { Modal, Button } from 'react-bootstrap';

/**
 * Componente modal reutilizável para exibir mensagens de sucesso ou erro.
 * Resolve o problema de travamento do teclado no Electron.
 * * @param {boolean} show - Controla a visibilidade do modal.
 * @param {string} message - O conteúdo da mensagem a ser exibida.
 * @param {boolean} isError - Se true, exibe o estilo de erro (vermelho).
 * @param {function} onClose - Função a ser chamada ao fechar o modal.
 */
const FeedbackModal = ({ show, message, isError, onClose }) => {
  
  // ✅ CORREÇÃO IPC E FOCO: Gerencia o foco da janela nativa do Electron.
  useEffect(() => {
    // Verifica se a API foi exposta pelo preload script
    if (window.electronAPI && window.electronAPI.focusWindow) {
      if (show) {
        // Modal ABRINDO: Força o foco para o Electron após um pequeno delay.
        setTimeout(() => window.electronAPI.focusWindow(), 50);
      } else {
        // Modal FECHANDO: Garante que o foco volte para a aplicação principal.
        window.electronAPI.focusWindow();
      }
    }
  }, [show]);

  if (!show) return null;

  return (
    // ✅ AJUSTE FOCO: enforceFocus={false} resolve o conflito de foco do teclado.
    <Modal show={show} onHide={onClose} backdrop="static" keyboard={false} enforceFocus={false}>
      <Modal.Header closeButton className={isError ? "bg-danger text-white" : "bg-success text-white"}>
        <Modal.Title>{isError ? "Erro na Operação" : "Sucesso!"}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>{message}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button variant={isError ? "danger" : "primary"} onClick={onClose}>
          OK
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default FeedbackModal;
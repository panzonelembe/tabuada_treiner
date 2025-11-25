import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Minus, X, Divide, History } from 'lucide-react';

const API_URL = 'http://127.0.0.1:5000/api';

// Constantes globais
const operations = {
  addition: { symbol: '+', icon: Plus, name: 'Adição' },
  subtraction: { symbol: '-', icon: Minus, name: 'Subtração' },
  multiplication: { symbol: '×', icon: X, name: 'Multiplicação' },
  division: { symbol: '÷', icon: Divide, name: 'Divisão' },
};

const difficultyLevels = {
  easy: { max: 5, time: 30, label: 'Fácil' },
  medium: { max: 10, time: 20, label: 'Médio' },
  hard: { max: 12, time: 15, label: 'Difícil' },
  mixed: { max: 10, time: 10, label: 'Misto' },
};

const totalQuestions = 10;

const TabuadaTrainer = () => {
  // Estados de autenticação
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState([]);

  // Estados do jogo
  const [gameMode, setGameMode] = useState('menu');
  const [selectedOperation, setSelectedOperation] = useState(null);
  const [difficulty, setDifficulty] = useState('easy');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [questionCount, setQuestionCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackType, setFeedbackType] = useState('');
  const [statistics, setStatistics] = useState({
    correct: 0,
    wrong: 0,
    totalTime: 0,
  });

  // Login
  const login = async () => {
    setAuthError('');
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      
      if (res.ok) {
        setToken(data.token);
        setUser({ username: data.username });
        console.log('✅ Login bem-sucedido!');
      } else {
        setAuthError(data.msg || 'Erro ao fazer login');
      }
    } catch (err) {
      setAuthError('Erro de conexão. Certifique-se que o backend está rodando na porta 5000');
      console.error('Erro de login:', err);
    }
  };

  // Registro
  const register = async () => {
    setAuthError('');
    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      
      if (res.ok) {
        setAuthError('✅ Conta criada! Faça login agora.');
      } else {
        setAuthError(data.msg || 'Erro ao registrar');
      }
    } catch (err) {
      setAuthError('Erro de conexão. Certifique-se que o backend está rodando na porta 5000');
      console.error('Erro de registro:', err);
    }
  };

  // Logout
  const logout = () => {
    setUser(null);
    setToken(null);
    setGameMode('menu');
  };

  // Carregar histórico
  const loadHistory = async () => {
    try {
      const res = await fetch(`${API_URL}/history`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
        setShowHistory(true);
      } else {
        console.error('Erro ao carregar histórico');
      }
    } catch (err) {
      console.error('Erro ao carregar histórico:', err);
    }
  };

  // Gerar questão
  const generateQuestion = useCallback(() => {
    const maxNum = difficultyLevels[difficulty].max;
    let num1, num2, answer, opKey;

    if (difficulty === 'mixed') {
      const keys = Object.keys(operations);
      opKey = keys[Math.floor(Math.random() * keys.length)];
    } else {
      opKey = selectedOperation;
    }

    switch (opKey) {
      case 'addition':
        num1 = Math.floor(Math.random() * maxNum) + 1;
        num2 = Math.floor(Math.random() * maxNum) + 1;
        answer = num1 + num2;
        break;
      case 'subtraction':
        num1 = Math.floor(Math.random() * maxNum) + 1;
        num2 = Math.floor(Math.random() * num1) + 1;
        answer = num1 - num2;
        break;
      case 'multiplication':
        num1 = Math.floor(Math.random() * maxNum) + 1;
        num2 = Math.floor(Math.random() * maxNum) + 1;
        answer = num1 * num2;
        break;
      case 'division':
        num2 = Math.floor(Math.random() * maxNum) + 1;
        answer = Math.floor(Math.random() * maxNum) + 1;
        num1 = num2 * answer;
        break;
      default:
        num1 = 0;
        num2 = 0;
        answer = 0;
    }

    setCurrentQuestion({ num1, num2, answer, opKey });
    setUserAnswer('');
    setTimeLeft(difficultyLevels[difficulty].time);
  }, [difficulty, selectedOperation]);

  // Próxima questão
  const nextQuestion = useCallback(() => {
    const newCount = questionCount + 1;
    setQuestionCount(newCount);
    if (newCount >= totalQuestions) {
      setGameMode('results');
    } else {
      generateQuestion();
    }
  }, [questionCount, generateQuestion]);

  // Resposta errada
  const handleWrongAnswer = useCallback(() => {
    const newLives = lives - 1;
    setLives(newLives);
    setStreak(0);
    setFeedbackType('wrong');
    setShowFeedback(true);
    setStatistics(prev => ({
      ...prev,
      wrong: prev.wrong + 1,
    }));
    
    if (newLives === 0) {
      setTimeout(() => {
        setShowFeedback(false);
        setGameMode('results');
      }, 1500);
    } else {
      setTimeout(() => {
        setShowFeedback(false);
        nextQuestion();
      }, 1500);
    }
  }, [lives, nextQuestion]);

  // Timer
  useEffect(() => {
    if (gameMode === 'playing' && timeLeft > 0 && !showFeedback) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && gameMode === 'playing' && !showFeedback) {
      handleWrongAnswer();
    }
  }, [timeLeft, gameMode, showFeedback, handleWrongAnswer]);

  // Iniciar jogo
  const startGame = (operation) => {
    setSelectedOperation(operation);
    setGameMode('playing');
    setScore(0);
    setStreak(0);
    setLives(3);
    setQuestionCount(0);
    setStatistics({ correct: 0, wrong: 0, totalTime: 0 });
    setTimeout(() => {
      if (operation === 'mixed') {
        setDifficulty('mixed');
      }
      generateQuestion();
    }, 100);
  };

  // Resposta correta
  const handleCorrectAnswer = () => {
    const timeBonus = Math.floor(timeLeft / 2);
    const streakBonus = streak >= 3 ? 50 : 0;
    const newScore = score + 100 + timeBonus + streakBonus;

    setScore(newScore);
    setStreak(streak + 1);
    setFeedbackType('correct');
    setShowFeedback(true);
    setStatistics(prev => ({
      ...prev,
      correct: prev.correct + 1,
      totalTime: prev.totalTime + (difficultyLevels[difficulty].time - timeLeft),
    }));

    setTimeout(() => {
      setShowFeedback(false);
      nextQuestion();
    }, 1500);
  };

  // Verificar resposta
  const handleAnswer = () => {
    if (userAnswer === '' || showFeedback) return;
    const isCorrect = parseInt(userAnswer) === currentQuestion.answer;

    if (isCorrect) {
      handleCorrectAnswer();
    } else {
      handleWrongAnswer();
    }
  };

  // Salvar pontuação
  const saveScore = useCallback(async () => {
    if (!user || !token) return;
    
    try {
      const res = await fetch(`${API_URL}/save-game`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          operation: difficulty === 'mixed' ? 'mixed' : selectedOperation,
          difficulty,
          score,
          correct: statistics.correct,
          wrong: statistics.wrong,
          totalTime: statistics.totalTime,
        }),
      });
      
      if (res.ok) {
        console.log('✅ Jogo salvo com sucesso!');
      } else {
        console.error('❌ Erro ao salvar jogo');
      }
    } catch (err) {
      console.error('❌ Erro ao salvar:', err);
    }
  }, [user, token, difficulty, selectedOperation, score, statistics]);

  // Salvar ao terminar
  useEffect(() => {
    if (gameMode === 'results') {
      saveScore();
    }
  }, [gameMode, saveScore]);

  // Estilos inline
  const styles = {
    container: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
    },
    loginContainer: {
      background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
    },
    historyContainer: {
      background: 'linear-gradient(135deg, #60a5fa 0%, #a855f7 100%)',
    },
    menuContainer: {
      background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
    },
    gameContainer: {
      background: 'linear-gradient(135deg, #4ade80 0%, #3b82f6 100%)',
    },
    resultsContainer: {
      background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
    },
    card: {
      background: 'white',
      borderRadius: '20px',
      padding: '40px',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      maxWidth: '400px',
      width: '100%',
    },
    input: {
      width: '100%',
      padding: '16px',
      borderRadius: '12px',
      fontSize: '18px',
      border: '2px solid #d1d5db',
      outline: 'none',
      marginBottom: '16px',
    },
    button: {
      padding: '12px 24px',
      borderRadius: '12px',
      fontSize: '16px',
      fontWeight: 'bold',
      border: 'none',
      cursor: 'pointer',
      transition: 'all 0.3s',
    },
    buttonGreen: {
      background: '#22c55e',
      color: 'white',
    },
    buttonBlue: {
      background: '#3b82f6',
      color: 'white',
    },
    buttonRed: {
      background: '#ef4444',
      color: 'white',
    },
    title: {
      fontSize: '48px',
      fontWeight: 'bold',
      color: 'white',
      marginBottom: '32px',
      textAlign: 'center',
    },
    error: {
      color: '#dc2626',
      marginTop: '16px',
      textAlign: 'center',
      fontWeight: '600',
    },
  };

  // Tela de login
  if (!user) {
    return (
      <div style={{...styles.container, ...styles.loginContainer}}>
        <h1 style={styles.title}>🎓 Tabuada Divertida</h1>
        <div style={styles.card}>
          <input
            type="text"
            placeholder="Usuário"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={styles.input}
          />
          <input
            type="password"
            placeholder="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && login()}
            style={styles.input}
          />
          <div style={{display: 'flex', gap: '16px'}}>
            <button 
              onClick={login} 
              style={{...styles.button, ...styles.buttonGreen, flex: 1}}>
              Entrar
            </button>
            <button 
              onClick={register} 
              style={{...styles.button, ...styles.buttonBlue, flex: 1}}>
              Registrar
            </button>
          </div>
          {authError && <p style={styles.error}>{authError}</p>}
        </div>
      </div>
    );
  }

  // Tela de histórico
  if (showHistory) {
    return (
      <div style={{...styles.container, ...styles.historyContainer}}>
        <div style={{...styles.card, maxWidth: '800px'}}>
          <h1 style={{fontSize: '36px', fontWeight: 'bold', marginBottom: '24px', textAlign: 'center'}}>
            📊 Histórico de Jogos
          </h1>
          
          {history.length === 0 ? (
            <p style={{textAlign: 'center', color: '#6b7280', fontSize: '20px', padding: '32px'}}>
              Nenhum jogo salvo ainda!
            </p>
          ) : (
            <div style={{maxHeight: '400px', overflowY: 'auto'}}>
              {history.map((game) => (
                <div key={game.id} style={{
                  background: 'linear-gradient(90deg, #f3e8ff 0%, #fce7f3 100%)',
                  padding: '16px',
                  borderRadius: '12px',
                  marginBottom: '12px',
                }}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div>
                      <p style={{fontWeight: 'bold', fontSize: '18px'}}>
                        {game.operation} - {game.difficulty}
                      </p>
                      <p style={{fontSize: '14px', color: '#6b7280'}}>{game.played_at}</p>
                    </div>
                    <div style={{textAlign: 'right'}}>
                      <p style={{fontWeight: 'bold', fontSize: '20px', color: '#a855f7'}}>
                        {game.score} pts
                      </p>
                      <p style={{fontSize: '14px'}}>
                        Precisão: {game.accuracy} | Tempo: {game.avg_time}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          
          <button 
            onClick={() => setShowHistory(false)}
            style={{...styles.button, ...styles.buttonBlue, width: '100%', marginTop: '24px'}}>
            Voltar ao Menu
          </button>
        </div>
      </div>
    );
  }

  // Menu principal
  if (gameMode === 'menu') {
    return (
      <div style={{...styles.container, ...styles.menuContainer}}>
        <div style={{position: 'absolute', top: '16px', right: '16px', display: 'flex', gap: '8px'}}>
          <button 
            onClick={loadHistory}
            style={{...styles.button, background: 'white', color: '#a855f7', display: 'flex', alignItems: 'center', gap: '8px'}}>
            <History size={20} />
            Histórico
          </button>
          <button 
            onClick={logout}
            style={{...styles.button, ...styles.buttonRed}}>
            Sair
          </button>
        </div>
        
        <h1 style={styles.title}>Olá, {user.username}! 👋</h1>
        
        <div style={{...styles.card, maxWidth: '600px', marginBottom: '24px'}}>
          <h2 style={{fontSize: '24px', fontWeight: '600', marginBottom: '16px', textAlign: 'center'}}>
            Escolha a dificuldade
          </h2>
          <div style={{display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center'}}>
            {Object.entries(difficultyLevels).map(([key, level]) => (
              <button 
                key={key} 
                onClick={() => setDifficulty(key)}
                style={{
                  ...styles.button,
                  background: difficulty === key ? '#eab308' : '#9ca3af',
                  color: 'white',
                }}>
                {level.label}
              </button>
            ))}
          </div>
        </div>

        <h2 style={{fontSize: '32px', fontWeight: '600', color: 'white', marginBottom: '16px'}}>
          Escolha a operação
        </h2>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', maxWidth: '600px'}}>
          {Object.entries(operations).map(([key, op]) => {
            const Icon = op.icon;
            return (
              <button 
                key={key} 
                onClick={() => startGame(key)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
                  color: 'white',
                  padding: '32px',
                  borderRadius: '16px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                }}>
                <Icon size={48} style={{marginBottom: '8px'}} />
                <span style={{fontSize: '32px', fontWeight: 'bold', marginBottom: '4px'}}>{op.symbol}</span>
                <span style={{fontSize: '14px'}}>{op.name}</span>
              </button>
            );
          })}
          <button 
            onClick={() => startGame('mixed')}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #ef4444 0%, #f97316 100%)',
              color: 'white',
              padding: '32px',
              borderRadius: '16px',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            }}>
            <span style={{fontSize: '40px', marginBottom: '8px'}}>🎲</span>
            <span style={{fontWeight: 'bold', fontSize: '20px'}}>Misto</span>
            <span style={{fontSize: '14px'}}>Todas Operações</span>
          </button>
        </div>
      </div>
    );
  }

  // Tela de jogo
  if (gameMode === 'playing' && currentQuestion) {
    const op = operations[currentQuestion.opKey] || {};
    return (
      <div style={{...styles.container, ...styles.gameContainer}}>
        <div style={{...styles.card, marginBottom: '24px', maxWidth: '600px'}}>
          <div style={{display: 'flex', gap: '32px', justifyContent: 'center', alignItems: 'center'}}>
            <div style={{textAlign: 'center'}}>
              <p style={{fontSize: '14px', color: '#6b7280'}}>Pontuação</p>
              <p style={{fontSize: '32px', fontWeight: 'bold', color: '#a855f7'}}>{score}</p>
            </div>
            <div style={{textAlign: 'center'}}>
              <p style={{fontSize: '14px', color: '#6b7280'}}>Vidas</p>
              <p style={{fontSize: '32px', fontWeight: 'bold', color: '#ef4444'}}>{'❤️'.repeat(lives)}</p>
            </div>
            <div style={{textAlign: 'center'}}>
              <p style={{fontSize: '14px', color: '#6b7280'}}>Tempo</p>
              <p style={{
                fontSize: '32px',
                fontWeight: 'bold',
                color: timeLeft <= 5 ? '#ef4444' : '#3b82f6',
                animation: timeLeft <= 5 ? 'pulse 1s infinite' : 'none'
              }}>
                {timeLeft}s
              </p>
            </div>
            <div style={{textAlign: 'center'}}>
              <p style={{fontSize: '14px', color: '#6b7280'}}>Questão</p>
              <p style={{fontSize: '32px', fontWeight: 'bold', color: '#1f2937'}}>
                {questionCount + 1}/{totalQuestions}
              </p>
            </div>
          </div>
        </div>

        <div style={{...styles.card, maxWidth: '600px'}}>
          <h3 style={{fontSize: '64px', marginBottom: '24px', fontWeight: 'bold', color: '#1f2937', textAlign: 'center'}}>
            {currentQuestion.num1} 
            <span style={{color: '#a855f7', margin: '0 16px'}}>{op.symbol}</span>
            {currentQuestion.num2} 
            <span style={{color: '#a855f7', margin: '0 16px'}}>=</span>
            <span style={{color: '#3b82f6'}}>?</span>
          </h3>
          <input
            type="number"
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleAnswer()}
            style={{
              fontSize: '40px',
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '24px',
              textAlign: 'center',
              width: '200px',
              border: '4px solid #a78bfa',
              outline: 'none',
              display: 'block',
              margin: '0 auto 24px auto',
            }}
            autoFocus
            disabled={showFeedback}
          />
          <button 
            onClick={handleAnswer}
            disabled={showFeedback}
            style={{
              ...styles.button,
              ...styles.buttonGreen,
              width: '100%',
              fontSize: '20px',
              padding: '16px',
              opacity: showFeedback ? 0.5 : 1,
              cursor: showFeedback ? 'not-allowed' : 'pointer',
            }}>
            Confirmar ✓
          </button>
        </div>

        {showFeedback && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0, 0, 0, 0.5)',
            zIndex: 50,
          }}>
            <div style={{
              background: feedbackType === 'correct' ? '#22c55e' : '#ef4444',
              color: 'white',
              fontSize: '64px',
              fontWeight: 'bold',
              padding: '80px',
              borderRadius: '24px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              animation: 'bounce 1s infinite',
            }}>
              {feedbackType === 'correct' ? '✓ Correto!' : '✗ Errado!'}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Tela de resultados
  if (gameMode === 'results') {
    const accuracy = statistics.correct + statistics.wrong > 0
      ? Math.round((statistics.correct / (statistics.correct + statistics.wrong)) * 100)
      : 0;
    
    return (
      <div style={{...styles.container, ...styles.resultsContainer}}>
        <div style={{...styles.card, maxWidth: '500px'}}>
          <h1 style={{fontSize: '48px', fontWeight: 'bold', marginBottom: '24px', color: '#1f2937', textAlign: 'center'}}>
            🏆 Resultados
          </h1>
          
          <div style={{marginBottom: '32px'}}>
            <div style={{
              background: 'linear-gradient(90deg, #fbbf24 0%, #f97316 100%)',
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <p style={{fontSize: '18px', color: 'white'}}>Pontuação Final</p>
              <p style={{fontSize: '40px', fontWeight: 'bold', color: 'white'}}>{score}</p>
            </div>
            
            <div style={{
              background: 'linear-gradient(90deg, #4ade80 0%, #3b82f6 100%)',
              padding: '16px',
              borderRadius: '12px',
              marginBottom: '16px',
            }}>
              <p style={{fontSize: '18px', color: 'white'}}>Acertos</p>
              <p style={{fontSize: '40px', fontWeight: 'bold', color: 'white'}}>
                {statistics.correct}/{statistics.correct + statistics.wrong}
              </p>
            </div>
            
            <div style={{
              background: 'linear-gradient(90deg, #a855f7 0%, #ec4899 100%)',
              padding: '16px',
              borderRadius: '12px',
            }}>
              <p style={{fontSize: '18px', color: 'white'}}>Precisão</p>
              <p style={{fontSize: '40px', fontWeight: 'bold', color: 'white'}}>{accuracy}%</p>
            </div>
          </div>
          
          <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
            <button 
              onClick={() => startGame(selectedOperation)}
              style={{...styles.button, ...styles.buttonGreen, width: '100%', fontSize: '18px', padding: '16px'}}>
              🔄 Jogar Novamente
            </button>
            <button 
              onClick={() => setGameMode('menu')}
              style={{...styles.button, ...styles.buttonBlue, width: '100%', fontSize: '18px', padding: '16px'}}>
              🏠 Menu Principal
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default TabuadaTrainer;
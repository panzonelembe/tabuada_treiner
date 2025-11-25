# app.py
from flask import Flask, request, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
import os

app = Flask(__name__)

# ==================== CONFIGURAÇÃO ====================
app.config['SECRET_KEY'] = 'tabuada-secret-key-super-segura-2025'
app.config['JWT_SECRET_KEY'] = 'jwt-tabuada-key-super-segura-2025'
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///tabuada.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# CORS - Permite requisições do frontend
CORS(app, 
     origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173"],
     supports_credentials=True,
     allow_headers=["Content-Type", "Authorization"],
     methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])

db = SQLAlchemy(app)
jwt = JWTManager(app)

# ==================== MODELOS DO BANCO ====================
class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    password = db.Column(db.String(200), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relacionamento
    sessions = db.relationship('GameSession', backref='user', lazy=True, cascade='all, delete-orphan')
    
    def __repr__(self):
        return f'<User {self.username}>'

class GameSession(db.Model):
    __tablename__ = 'game_sessions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    operation = db.Column(db.String(20), nullable=False)  # addition, subtraction, multiplication, division, mixed
    difficulty = db.Column(db.String(20), nullable=False)  # easy, medium, hard, mixed
    score = db.Column(db.Integer, nullable=False, default=0)
    correct = db.Column(db.Integer, nullable=False, default=0)
    wrong = db.Column(db.Integer, nullable=False, default=0)
    accuracy = db.Column(db.Float, nullable=False, default=0.0)
    avg_time = db.Column(db.Float, nullable=False, default=0.0)
    played_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    
    def __repr__(self):
        return f'<GameSession {self.id} - User {self.user_id}>'
    
    def to_dict(self):
        """Converte objeto para dicionário"""
        op_names = {
            'addition': 'Adição',
            'subtraction': 'Subtração',
            'multiplication': 'Multiplicação',
            'division': 'Divisão',
            'mixed': 'Misto'
        }
        
        return {
            'id': self.id,
            'operation': op_names.get(self.operation, self.operation),
            'difficulty': self.difficulty.title(),
            'score': self.score,
            'accuracy': f"{self.accuracy}%",
            'avg_time': f"{self.avg_time}s",
            'played_at': self.played_at.strftime("%d/%m/%Y %H:%M")
        }

# ==================== CRIAR BANCO DE DADOS ====================
def init_db():
    """Inicializa o banco de dados"""
    with app.app_context():
        db.create_all()
        print("✅ Banco de dados inicializado com sucesso!")

# ==================== HANDLERS DE ERRO JWT ====================
@jwt.invalid_token_loader
def invalid_token_callback(error):
    return jsonify({'msg': 'Token inválido ou mal formatado'}), 401

@jwt.expired_token_loader
def expired_token_callback(jwt_header, jwt_payload):
    return jsonify({'msg': 'Token expirado. Faça login novamente'}), 401

@jwt.unauthorized_loader
def unauthorized_callback(error):
    return jsonify({'msg': 'Token de autorização não fornecido'}), 401

# ==================== ROTAS DA API ====================

# Rota de teste/saúde
@app.route('/api/health', methods=['GET'])
def health_check():
    """Verifica se a API está funcionando"""
    try:
        users_count = User.query.count()
        games_count = GameSession.query.count()
        
        return jsonify({
            'status': 'online',
            'message': '🎓 Backend Tabuada Trainer está funcionando!',
            'database': 'conectado',
            'statistics': {
                'total_users': users_count,
                'total_games': games_count
            }
        }), 200
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500

# Registro de usuário
@app.route('/api/register', methods=['POST', 'OPTIONS'])
def register():
    """Registra um novo usuário"""
    if request.method == 'OPTIONS':
        return '', 204
    
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'msg': 'Dados não fornecidos'}), 400
        
        username = data.get('username', '').strip()
        password = data.get('password', '')
        
        # Validações
        if not username or not password:
            return jsonify({'msg': 'Usuário e senha são obrigatórios'}), 400
        
        if len(username) < 3:
            return jsonify({'msg': 'Usuário deve ter pelo menos 3 caracteres'}), 400
        
        if len(password) < 3:
            return jsonify({'msg': 'Senha deve ter pelo menos 3 caracteres'}), 400
        
        # Verifica se usuário já existe
        if User.query.filter_by(username=username).first():
            return jsonify({'msg': 'Usuário já existe. Escolha outro nome'}), 400
        
        # Cria novo usuário
        hashed_password = generate_password_hash(password, method='pbkdf2:sha256')
        new_user = User(username=username, password=hashed_password)
        
        db.session.add(new_user)
        db.session.commit()
        
        print(f"✅ Novo usuário registrado: {username} (ID: {new_user.id})")
        
        return jsonify({
            'msg': 'Conta criada com sucesso!',
            'user_id': new_user.id,
            'username': new_user.username
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Erro no registro: {str(e)}")
        return jsonify({'msg': f'Erro ao criar conta: {str(e)}'}), 500

# Login de usuário
@app.route('/api/login', methods=['POST', 'OPTIONS'])
def login():
    """Autentica um usuário e retorna token JWT"""
    if request.method == 'OPTIONS':
        return '', 204
    
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'msg': 'Dados não fornecidos'}), 400
        
        username = data.get('username', '').strip()
        password = data.get('password', '')
        
        if not username or not password:
            return jsonify({'msg': 'Usuário e senha são obrigatórios'}), 400
        
        # Busca usuário
        user = User.query.filter_by(username=username).first()
        
        if not user:
            return jsonify({'msg': 'Credenciais inválidas'}), 401
        
        # Verifica senha
        if not check_password_hash(user.password, password):
            return jsonify({'msg': 'Credenciais inválidas'}), 401
        
        # Gera token JWT
        access_token = create_access_token(identity=user.id)
        
        print(f"✅ Login bem-sucedido: {username} (ID: {user.id})")
        
        return jsonify({
            'token': access_token,
            'username': user.username,
            'user_id': user.id,
            'msg': 'Login realizado com sucesso!'
        }), 200
        
    except Exception as e:
        print(f"❌ Erro no login: {str(e)}")
        return jsonify({'msg': f'Erro ao fazer login: {str(e)}'}), 500

# Salvar jogo
@app.route('/api/save-game', methods=['POST', 'OPTIONS'])
@jwt_required()
def save_game():
    """Salva os resultados de um jogo"""
    if request.method == 'OPTIONS':
        return '', 204
    
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        if not data:
            return jsonify({'msg': 'Dados do jogo não fornecidos'}), 400
        
        # Extrai dados do jogo
        operation = data.get('operation')
        difficulty = data.get('difficulty')
        score = data.get('score', 0)
        correct = data.get('correct', 0)
        wrong = data.get('wrong', 0)
        total_time = data.get('totalTime', 0)
        
        # Validações
        if not operation or not difficulty:
            return jsonify({'msg': 'Operação e dificuldade são obrigatórios'}), 400
        
        # Calcula estatísticas
        total_questions = correct + wrong
        accuracy = round((correct / total_questions) * 100, 2) if total_questions > 0 else 0
        avg_time = round(total_time / correct, 2) if correct > 0 else 0
        
        # Cria nova sessão de jogo
        new_session = GameSession(
            user_id=user_id,
            operation=operation,
            difficulty=difficulty,
            score=score,
            correct=correct,
            wrong=wrong,
            accuracy=accuracy,
            avg_time=avg_time
        )
        
        db.session.add(new_session)
        db.session.commit()
        
        print(f"✅ Jogo salvo - User ID: {user_id}, Score: {score}, Accuracy: {accuracy}%")
        
        return jsonify({
            'msg': 'Jogo salvo com sucesso!',
            'game_id': new_session.id,
            'score': score,
            'accuracy': accuracy
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Erro ao salvar jogo: {str(e)}")
        return jsonify({'msg': f'Erro ao salvar jogo: {str(e)}'}), 500

# Buscar histórico
@app.route('/api/history', methods=['GET', 'OPTIONS'])
@jwt_required()
def get_history():
    """Retorna o histórico de jogos do usuário"""
    if request.method == 'OPTIONS':
        return '', 204
    
    try:
        user_id = get_jwt_identity()
        
        # Busca últimos 20 jogos do usuário
        sessions = GameSession.query.filter_by(user_id=user_id)\
            .order_by(GameSession.played_at.desc())\
            .limit(20)\
            .all()
        
        # Converte para dicionário
        history = [session.to_dict() for session in sessions]
        
        print(f"✅ Histórico retornado - User ID: {user_id}, Jogos: {len(history)}")
        
        return jsonify(history), 200
        
    except Exception as e:
        print(f"❌ Erro ao buscar histórico: {str(e)}")
        return jsonify({'msg': f'Erro ao buscar histórico: {str(e)}'}), 500

# Estatísticas do usuário
@app.route('/api/stats', methods=['GET', 'OPTIONS'])
@jwt_required()
def get_stats():
    """Retorna estatísticas gerais do usuário"""
    if request.method == 'OPTIONS':
        return '', 204
    
    try:
        user_id = get_jwt_identity()
        
        # Busca todas as sessões do usuário
        sessions = GameSession.query.filter_by(user_id=user_id).all()
        
        if not sessions:
            return jsonify({
                'total_games': 0,
                'total_score': 0,
                'avg_accuracy': 0,
                'best_score': 0,
                'favorite_operation': 'Nenhuma'
            }), 200
        
        # Calcula estatísticas
        total_games = len(sessions)
        total_score = sum(s.score for s in sessions)
        avg_accuracy = round(sum(s.accuracy for s in sessions) / total_games, 2)
        best_score = max(s.score for s in sessions)
        
        # Operação favorita
        from collections import Counter
        operations = [s.operation for s in sessions]
        favorite_op = Counter(operations).most_common(1)[0][0] if operations else 'Nenhuma'
        
        op_names = {
            'addition': 'Adição',
            'subtraction': 'Subtração',
            'multiplication': 'Multiplicação',
            'division': 'Divisão',
            'mixed': 'Misto'
        }
        
        return jsonify({
            'total_games': total_games,
            'total_score': total_score,
            'avg_accuracy': avg_accuracy,
            'best_score': best_score,
            'favorite_operation': op_names.get(favorite_op, favorite_op)
        }), 200
        
    except Exception as e:
        print(f"❌ Erro ao buscar estatísticas: {str(e)}")
        return jsonify({'msg': f'Erro ao buscar estatísticas: {str(e)}'}), 500

# ==================== INICIALIZAÇÃO ====================
if __name__ == '__main__':
    # Inicializa o banco de dados
    init_db()
    
    # Banner de inicialização
    print("\n" + "="*70)
    print("   🎓 TABUADA TRAINER - BACKEND FLASK")
    print("="*70)
    print(f"   📍 Servidor rodando em: http://127.0.0.1:5000")
    print(f"   📍 API Base URL:        http://127.0.0.1:5000/api")
    print(f"   💾 Banco de dados:      {os.path.abspath('tabuada.db')}")
    print(f"   🌐 Frontend esperado:   http://localhost:3000 ou http://localhost:5173")
    print("="*70)
    print("   📋 ENDPOINTS DISPONÍVEIS:")
    print("      GET  /api/health      - Status do servidor")
    print("      POST /api/register    - Registrar novo usuário")
    print("      POST /api/login       - Fazer login (retorna JWT)")
    print("      POST /api/save-game   - Salvar jogo (requer token)")
    print("      GET  /api/history     - Buscar histórico (requer token)")
    print("      GET  /api/stats       - Estatísticas (requer token)")
    print("="*70)
    print("   💡 DICAS:")
    print("      - Token JWT expira em 7 dias")
    print("      - Histórico mostra últimos 20 jogos")
    print("      - CORS configurado para localhost:3000 e :5173")
    print("="*70 + "\n")
    
    # Inicia servidor
    app.run(
        debug=True,
        host='0.0.0.0',
        port=5000,
        threaded=True
    )
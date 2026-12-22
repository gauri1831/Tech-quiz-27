import os, json, uuid
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from dotenv import load_dotenv
from models import db, User, Branch, Quiz, Question, QuizLink, Attempt, Answer

load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-change-me')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///quiz.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)
migrate = Migrate(app, db)
CORS(app, supports_credentials=True)

# ---------- helpers ----------
def require_auth():
    uid = request.headers.get('X-User-Id')
    if not uid:
        return None, (jsonify({'error': 'auth required'}), 401)
    return int(uid), None

def parse_json(field, default=None):
    try:
        return json.loads(field) if field else default
    except Exception:
        return default

# ---------- auth ----------
@app.post('/api/auth/register')
def register():
    data = request.get_json() or {}
    if User.query.filter_by(username=data.get('username')).first():
        return jsonify({'error': 'username exists'}), 400
    u = User(username=data['username'], email=data.get('email', ''), role=data.get('role', 'creator'))
    u.set_password(data['password'])
    db.session.add(u); db.session.commit()
    return jsonify({'user': u.to_dict(), 'token': str(u.id)}), 201

@app.post('/api/auth/login')
def login():
    data = request.get_json() or {}
    u = User.query.filter_by(username=data.get('username')).first()
    if not u or not u.check_password(data.get('password', '')):
        return jsonify({'error': 'invalid credentials'}), 401
    return jsonify({'user': u.to_dict(), 'token': str(u.id)})

@app.get('/api/auth/me')
def me():
    uid, err = require_auth()
    if err: return err
    u = db.session.get(User, uid)
    return jsonify({'user': u.to_dict()})

# ---------- branches ----------
@app.get('/api/branches')
def list_branches():
    return jsonify([b.to_dict() for b in Branch.query.all()])

@app.post('/api/branches')
def create_branch():
    uid, err = require_auth()
    if err: return err
    data = request.get_json() or {}
    b = Branch(name=data['name'], code=data['code'])
    db.session.add(b); db.session.commit()
    return jsonify(b.to_dict()), 201

# ---------- quizzes ----------
@app.get('/api/quizzes')
def list_quizzes():
    uid, err = require_auth()
    if err: return err
    return jsonify([q.to_dict() for q in Quiz.query.filter_by(creator_id=uid).all()])

@app.post('/api/quizzes')
def create_quiz():
    uid, err = require_auth()
    if err: return err
    data = request.get_json() or {}
    q = Quiz(
        title=data['title'], description=data.get('description', ''),
        creator_id=uid, settings=json.dumps(data.get('settings', {})),
        user_fields=json.dumps(data.get('user_fields', [])),
        is_active=data.get('is_active', True)
    )
    db.session.add(q); db.session.commit()
    return jsonify(q.to_dict()), 201

@app.get('/api/quizzes/<int:qid>')
def get_quiz(qid):
    uid, err = require_auth()
    if err: return err
    q = db.session.get(Quiz, qid)
    if not q or q.creator_id != uid:
        return jsonify({'error': 'not found'}), 404
    d = q.to_dict()
    d['questions'] = [x.to_dict() for x in q.questions]
    d['links'] = [l.to_dict() for l in q.links]
    return jsonify(d)

@app.put('/api/quizzes/<int:qid>')
def update_quiz(qid):
    uid, err = require_auth()
    if err: return err
    q = db.session.get(Quiz, qid)
    if not q or q.creator_id != uid:
        return jsonify({'error': 'not found'}), 404
    data = request.get_json() or {}
    for k in ['title', 'description', 'is_active']:
        if k in data: setattr(q, k, data[k])
    if 'settings' in data: q.settings = json.dumps(data['settings'])
    if 'user_fields' in data: q.user_fields = json.dumps(data['user_fields'])
    db.session.commit()
    return jsonify(q.to_dict())

@app.delete('/api/quizzes/<int:qid>')
def delete_quiz(qid):
    uid, err = require_auth()
    if err: return err
    q = db.session.get(Quiz, qid)
    if not q or q.creator_id != uid:
        return jsonify({'error': 'not found'}), 404
    db.session.delete(q); db.session.commit()
    return jsonify({'ok': True})

# ---------- questions ----------
@app.get('/api/quizzes/<int:qid>/questions')
def list_questions(qid):
    uid, err = require_auth()
    if err: return err
    qs = Question.query.filter_by(quiz_id=qid).order_by(Question.order_index).all()
    return jsonify([x.to_dict() for x in qs])

@app.post('/api/quizzes/<int:qid>/questions')
def create_question(qid):
    uid, err = require_auth()
    if err: return err
    data = request.get_json() or {}
    qx = Question(
        quiz_id=qid, branch_id=data.get('branch_id'),
        question_text=data['question_text'], question_type=data.get('question_type', 'mcq'),
        options=json.dumps(data.get('options')) if data.get('options') else None,
        correct_answer=data.get('correct_answer'), points=data.get('points', 1),
        order_index=data.get('order_index', 0)
    )
    db.session.add(qx); db.session.commit()
    return jsonify(qx.to_dict()), 201

@app.put('/api/questions/<int:qid>')
def update_question(qid):
    uid, err = require_auth()
    if err: return err
    qx = db.session.get(Question, qid)
    if not qx or db.session.get(Quiz, qx.quiz_id).creator_id != uid:
        return jsonify({'error': 'not found'}), 404
    data = request.get_json() or {}
    for k in ['question_text', 'question_type', 'correct_answer', 'points', 'order_index', 'branch_id']:
        if k in data: setattr(qx, k, data[k])
    if 'options' in data: qx.options = json.dumps(data['options']) if data['options'] else None
    db.session.commit()
    return jsonify(qx.to_dict())

@app.delete('/api/questions/<int:qid>')
def delete_question(qid):
    uid, err = require_auth()
    if err: return err
    qx = db.session.get(Question, qid)
    if not qx or db.session.get(Quiz, qx.quiz_id).creator_id != uid:
        return jsonify({'error': 'not found'}), 404
    db.session.delete(qx); db.session.commit()
    return jsonify({'ok': True})

# ---------- quiz links ----------
@app.post('/api/quizzes/<int:qid>/links')
def create_link(qid):
    uid, err = require_auth()
    if err: return err
    data = request.get_json() or {}
    link = QuizLink(
        quiz_id=qid, link_code=data.get('link_code') or uuid.uuid4().hex[:8],
        title=data.get('title'), settings_overrides=json.dumps(data.get('settings_overrides', {})),
        max_attempts=data.get('max_attempts', 0),
        expires_at=datetime.fromisoformat(data['expires_at']) if data.get('expires_at') else None
    )
    db.session.add(link); db.session.commit()
    return jsonify(link.to_dict()), 201

@app.get('/api/quizzes/<int:qid>/links')
def list_links(qid):
    uid, err = require_auth()
    if err: return err
    return jsonify([l.to_dict() for l in QuizLink.query.filter_by(quiz_id=qid).all()])

# ---------- public quiz flow ----------
@app.get('/api/quiz/public/<code>')
def public_quiz_config(code):
    link = QuizLink.query.filter_by(link_code=code).first()
    if not link:
        return jsonify({'error': 'invalid link'}), 404
    quiz = db.session.get(Quiz, link.quiz_id)
    if not quiz or not quiz.is_active:
        return jsonify({'error': 'quiz inactive'}), 404
    return jsonify({
        'link': link.to_dict(),
        'quiz': {'id': quiz.id, 'title': quiz.title, 'description': quiz.description},
        'user_fields': parse_json(quiz.user_fields, []),
        'settings': {**parse_json(quiz.settings, {}), **parse_json(link.settings_overrides, {})}
    })

@app.post('/api/attempts')
def start_attempt():
    data = request.get_json() or {}
    link = QuizLink.query.filter_by(link_code=data.get('link_code')).first()
    if not link:
        return jsonify({'error': 'invalid link'}), 404
    att = Attempt(quiz_link_id=link.id, user_data=json.dumps(data.get('user_data', {})), branch=data.get('branch'))
    db.session.add(att); db.session.commit()
    return jsonify({'attempt_id': att.id})

@app.get('/api/attempts/<int:aid>/questions')
def get_attempt_questions(aid):
    att = db.session.get(Attempt, aid)
    if not att:
        return jsonify({'error': 'not found'}), 404
    quiz = db.session.get(Quiz, att.link.quiz_id)
    qs = Question.query.filter_by(quiz_id=quiz.id).order_by(Question.order_index).all()
    # branch override: if question has a branch matching attempt branch, use that version
    out = []
    for qx in qs:
        use = qx
        if att.branch:
            bver = Question.query.filter_by(quiz_id=quiz.id, branch_id=Branch.query.filter_by(code=att.branch).first().id if Branch.query.filter_by(code=att.branch).first() else -1).first()
            if bver: use = bver
        out.append(use.to_dict())
    return jsonify(out)

@app.post('/api/attempts/<int:aid>/submit')
def submit_attempt(aid):
    att = db.session.get(Attempt, aid)
    if not att:
        return jsonify({'error': 'not found'}), 404
    data = request.get_json() or {}
    score = 0
    for ans in data.get('answers', []):
        qx = db.session.get(Question, ans['question_id'])
        correct = (qx.correct_answer or '').strip().lower() == str(ans.get('answer', '')).strip().lower()
        if correct: score += (qx.points or 1)
        db.session.add(Answer(attempt_id=aid, question_id=ans['question_id'], answer_text=ans.get('answer', ''), is_correct=correct))
    att.score = score
    att.completed_at = datetime.utcnow()
    db.session.commit()
    return jsonify({'score': score, 'total': att.link.quiz.questions.count()})

# ---------- attempts (creator view) ----------
@app.get('/api/quizzes/<int:qid>/attempts')
def list_attempts(qid):
    uid, err = require_auth()
    if err: return err
    q = db.session.get(Quiz, qid)
    if not q or q.creator_id != uid:
        return jsonify({'error': 'not found'}), 404
    out = []
    for link in q.links:
        for a in link.attempts:
            out.append({'id': a.id, 'link_code': link.link_code, 'user_data': a.user_data,
                        'branch': a.branch, 'score': a.score, 'started_at': a.started_at.isoformat() if a.started_at else None})
    return jsonify(out)

# ---------- init ----------
@app.before_request
def create_tables():
    db.create_all()

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)

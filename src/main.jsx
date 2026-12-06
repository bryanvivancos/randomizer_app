import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import App from './pages/App'
import Layout from './components/Layout'
import AvailableGame from './components/AvailableGame'
import Roulette from './pages/Roulette'
import NotFound from './pages/NotFound'
import "./index.css"
import RandNumGen from './pages/RandNumGen'
import { ProtectedRoute, SecretFriend } from './pages/SecretFriend'
import { SentSecretFriendConfirmation } from './pages/SentSecretFriendConfirmation'
import { SecretFriendProvider } from "./contexts/SecretFriendContext"

createRoot(document.getElementById('root')).render(
	<StrictMode>
		<HashRouter>
			<SecretFriendProvider>
				<Routes>
					<Route element={<Layout />}>
						<Route path='/' element={<App />} />
						<Route path='/roulette' element={<Roulette />} />
						<Route path='/rand-num-generator' element={<RandNumGen />} />
						<Route path='/secret-friend' element={
							<AvailableGame id='secret-friend'>
								<SecretFriend />
							</AvailableGame>
						} />
						<Route path='/secret-friend-sent-confirmation' element={
							<AvailableGame id='secret-friend'>
								<ProtectedRoute>
									<SentSecretFriendConfirmation />
								</ProtectedRoute>
							</AvailableGame>
						} />
						<Route path='/*' element={<NotFound />} />
					</Route>
				</Routes>
			</SecretFriendProvider>
		</HashRouter>
	</StrictMode>,
)
